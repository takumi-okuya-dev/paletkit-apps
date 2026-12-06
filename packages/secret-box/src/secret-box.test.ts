// 秘密の箱の単体のテスト：包んで開ける・ひもづけが違えば開けない・IV を使い回さない・鍵を替えても古い値を開ける・鍵の束の形。
// 生の鍵から導く箱と鍵つきのハッシュ（AD-35）：用途で鍵が分かれる・Node の HKDF と HMAC と同じ値になる。
import { createHmac, hkdfSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  KeyRingError,
  createSecretBox,
  deriveBox,
  deriveKeyedHash,
  generateRawKey,
} from "./index.ts";

/**
 * 決まったバイトの鍵（base64）。
 * @param fill 埋める値
 * @returns 32バイトの base64
 */
function key(fill: number): string {
  return btoa(String.fromCharCode(...new Uint8Array(32).fill(fill)));
}

describe("秘密の箱", () => {
  it("包んだ値は、同じひもづけで開ける", async () => {
    const box = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const sealed = await box.seal("トークンの値", "account-1");
    expect(sealed.keyVersion).toBe(1);
    expect(sealed.iv).toHaveLength(12);
    expect(new TextDecoder().decode(sealed.ciphertext)).not.toContain("トークン");
    await expect(box.open(sealed, "account-1")).resolves.toBe("トークンの値");
  });

  it("ひもづけが違えば開けない（別の行へ写しても使えない）", async () => {
    const box = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const sealed = await box.seal("値", "account-1");
    await expect(box.open(sealed, "account-2")).rejects.toThrow();
  });

  it("包むたびに IV を作りなおす", async () => {
    const box = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const a = await box.seal("同じ値", "x");
    const b = await box.seal("同じ値", "x");
    expect(a.iv).not.toEqual(b.iv);
  });

  it("鍵を替えても、古い版で包んだ値を開ける", async () => {
    const old = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const sealed = await old.seal("古い値", "x");
    const rotated = createSecretBox(JSON.stringify({ "1": key(1), "2": key(2) }), 2);
    await expect(rotated.open(sealed, "x")).resolves.toBe("古い値");
    expect((await rotated.seal("新しい値", "x")).keyVersion).toBe(2);
  });

  it("包んだ版の鍵がなければ KeyRingError", async () => {
    const old = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const sealed = await old.seal("値", "x");
    const other = createSecretBox(JSON.stringify({ "2": key(2) }), 2);
    await expect(other.open(sealed, "x")).rejects.toBeInstanceOf(KeyRingError);
  });

  it.each([
    ["JSON でない", "not json", 1],
    ["配列", "[]", 1],
    ["空", "{}", 1],
    ["版が数でない", JSON.stringify({ a: key(1) }), 1],
    ["鍵の長さが違う", JSON.stringify({ "1": btoa("short") }), 1],
    ["base64 でない", JSON.stringify({ "1": "!!!!" }), 1],
    ["今の版がない", JSON.stringify({ "1": key(1) }), 2],
  ])("鍵の束の形が合わなければ KeyRingError（%s）", (_label, json, version) => {
    expect(() => createSecretBox(json, version)).toThrow(KeyRingError);
  });

  it("エラーの文に鍵の値を入れない", () => {
    const secret = key(7);
    expect(() => createSecretBox(JSON.stringify({ "1": secret }), 9)).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining(secret) as string }),
    );
  });
});

describe("生の鍵から導く箱と鍵つきのハッシュ", () => {
  it("新しい生の鍵は32バイトで、毎回ちがう", () => {
    const a = generateRawKey();
    expect(atob(a)).toHaveLength(32);
    expect(generateRawKey()).not.toBe(a);
  });

  it("生の鍵は、秘密の箱でそのまま包んで開ける", async () => {
    const box = createSecretBox(JSON.stringify({ "1": key(1) }), 1);
    const raw = generateRawKey();
    const sealed = await box.seal(raw, "owner-1");
    await expect(box.open(sealed, "owner-1")).resolves.toBe(raw);
  });

  it("導いた箱で包んだ値は、同じ生の鍵・同じ用途・同じひもづけで開ける", async () => {
    const raw = key(3);
    const sealed = await (await deriveBox(raw, "content")).seal("メモの中身", "row-1");
    expect(sealed.iv).toHaveLength(12);
    expect(new TextDecoder().decode(sealed.ciphertext)).not.toContain("メモ");
    await expect((await deriveBox(raw, "content")).open(sealed, "row-1")).resolves.toBe(
      "メモの中身",
    );
  });

  it("導いた箱は、ひもづけ・用途・生の鍵のどれかが違えば開けない", async () => {
    const sealed = await (await deriveBox(key(3), "content")).seal("値", "row-1");
    await expect((await deriveBox(key(3), "content")).open(sealed, "row-2")).rejects.toThrow();
    await expect((await deriveBox(key(3), "other")).open(sealed, "row-1")).rejects.toThrow();
    await expect((await deriveBox(key(4), "content")).open(sealed, "row-1")).rejects.toThrow();
  });

  it("導いた箱は、包むたびに IV を作りなおす", async () => {
    const box = await deriveBox(key(3), "content");
    const a = await box.seal("同じ値", "x");
    const b = await box.seal("同じ値", "x");
    expect(a.iv).not.toEqual(b.iv);
  });

  it("鍵つきのハッシュは、同じ生の鍵・同じ用途・同じ値なら同じで、どれかが違えば違う", async () => {
    const hash = await deriveKeyedHash(key(3), "name");
    const a = await hash.digest("交流会");
    expect(a).toHaveLength(32);
    expect(await (await deriveKeyedHash(key(3), "name")).digest("交流会")).toEqual(a);
    expect(await hash.digest("交流会2")).not.toEqual(a);
    expect(await (await deriveKeyedHash(key(3), "other")).digest("交流会")).not.toEqual(a);
    expect(await (await deriveKeyedHash(key(4), "name")).digest("交流会")).not.toEqual(a);
  });

  it("鍵つきのハッシュは、HKDF-SHA256（salt は32バイトの0・info は hmac-sha256:<用途>）で導いた鍵の HMAC-SHA256 と同じ", async () => {
    const raw = key(5);
    const derived = Buffer.from(
      hkdfSync("sha256", Buffer.from(raw, "base64"), Buffer.alloc(32), "hmac-sha256:name", 32),
    );
    const expected = createHmac("sha256", derived).update("交流会", "utf8").digest();
    const actual = await (await deriveKeyedHash(raw, "name")).digest("交流会");
    expect(Buffer.from(actual).toString("hex")).toBe(expected.toString("hex"));
  });

  it.each([
    ["長さが違う", btoa("short")],
    ["base64 でない", "!!!!"],
  ])("生の鍵の形が合わなければ KeyRingError（%s）", async (_label, raw) => {
    await expect(deriveBox(raw, "content")).rejects.toBeInstanceOf(KeyRingError);
    await expect(deriveKeyedHash(raw, "name")).rejects.toBeInstanceOf(KeyRingError);
  });

  it("用途が空なら KeyRingError", async () => {
    await expect(deriveBox(key(3), "")).rejects.toBeInstanceOf(KeyRingError);
    await expect(deriveKeyedHash(key(3), "")).rejects.toBeInstanceOf(KeyRingError);
  });
});

// 手元の鍵を作る手順（scripts/local/env-keys.ts。AD-35）の確かめ：.env.example の印の鍵の束だけを、.env で空のときだけ作る。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOCAL_KEY_MARKER, fillLocalKeys, markedKeyRings } from "../../scripts/local/env-keys.ts";

const example = readFileSync(fileURLToPath(new URL("../../.env.example", import.meta.url)), "utf8");

/** 見本の .env.example（印は ALPHA だけ）。 */
const SAMPLE = [
  "# 説明",
  LOCAL_KEY_MARKER,
  "ALPHA_KEYS=",
  "ALPHA_KEY_VERSION=",
  "BETA_KEYS=",
  "",
].join("\n");

describe("手元の鍵を作る手順", () => {
  it(".env.example の印は、人物メモの鍵の束だけに付いている（トークンの鍵は作らない）", () => {
    expect(markedKeyRings(example)).toEqual(["PERSON_ENCRYPTION"]);
  });

  it("印の鍵の束が .env で空なら、版 1 の鍵の束を作り、印のない鍵の束は触らない", () => {
    const env = "APP_ENV=local\nALPHA_KEYS=\nALPHA_KEY_VERSION=\nBETA_KEYS=\n";
    const result = fillLocalKeys(SAMPLE, env, () => "k".repeat(44));
    expect(result.created).toEqual(["ALPHA_KEYS"]);
    expect(result.env).toBe(
      `APP_ENV=local\nALPHA_KEYS='{"1":"${"k".repeat(44)}"}'\nALPHA_KEY_VERSION=1\nBETA_KEYS=\n`,
    );
  });

  it("印の鍵の束が .env になければ、終わりに足す", () => {
    const result = fillLocalKeys(SAMPLE, "APP_ENV=local", () => "x");
    expect(result.env).toBe(`APP_ENV=local\nALPHA_KEYS='{"1":"x"}'\nALPHA_KEY_VERSION=1\n`);
  });

  it("入っている鍵は書きかえない（何度流しても同じ）", () => {
    const env = `ALPHA_KEYS='{"1":"old"}'\nALPHA_KEY_VERSION=1\n`;
    const result = fillLocalKeys(SAMPLE, env, () => "new");
    expect(result).toEqual({ env, created: [], missingVersions: [] });
  });

  it("値のあとにメモだけを書いた設定は空とみなして作る（API と同じ読み方）", () => {
    const result = fillLocalKeys(SAMPLE, "ALPHA_KEYS= # あとで\nALPHA_KEY_VERSION=\n", () => "x");
    expect(result.created).toEqual(["ALPHA_KEYS"]);
    expect(result.env).toBe(`ALPHA_KEYS='{"1":"x"}'\nALPHA_KEY_VERSION=1\n`);
  });

  it("鍵の束はあるのに今の版が空なら、書きかえずに知らせる", () => {
    const env = `ALPHA_KEYS='{"2":"old"}'\nALPHA_KEY_VERSION=\n`;
    expect(fillLocalKeys(SAMPLE, env, () => "new")).toEqual({
      env,
      created: [],
      missingVersions: ["ALPHA_KEY_VERSION"],
    });
  });

  it("作るたびに違う鍵にする（既定の作り方）", () => {
    const a = fillLocalKeys(SAMPLE, "").env;
    const b = fillLocalKeys(SAMPLE, "").env;
    expect(a).not.toBe(b);
    const ring = /ALPHA_KEYS='(.*)'/.exec(a)?.[1] ?? "";
    expect(
      Buffer.from((JSON.parse(ring) as Record<string, string>)["1"] ?? "", "base64"),
    ).toHaveLength(32);
  });

  it("印のすぐ下が鍵の束でなければ止める", () => {
    expect(() => markedKeyRings(`${LOCAL_KEY_MARKER}\nOTHER=\n`)).toThrow(/KEYS/);
  });
});

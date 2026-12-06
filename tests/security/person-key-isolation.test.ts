// 人物メモの中身を包む鍵（構成の決めごと AD-35）を、手で流す手順と CI に持ちこまないことの確かめ。
// 運営者が中身を戻す道を作らないため、手順（scripts/・apps/api/scripts/）と CI（.github/）に、鍵の設定の名前が出ないことを見る。
// 鍵は Cloud Run のサービスにだけ渡す（infra/ と apps/api/src/kernel/config.ts は対象の外）。手元の鍵は local:setup が
// .env.example の印から作る（名前を書かない）。ファイルの数は書かない（フォルダを読む）。
// あわせて、人物メモの中身を戻すファイル（modules/person/crypto.ts）を、person の外のコードが文字で指していないかも見る
// （lint の no-restricted-imports は import() と require を見ないため）。
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** 見るフォルダ（手で流す手順と CI）。 */
const WATCHED_DIRS = ["scripts", "apps/api/scripts", ".github"];

/** 出てはいけない名前（tests/ は見るフォルダの外なので、ここに書いてよい）。 */
const FORBIDDEN = "PERSON_ENCRYPTION";

/**
 * フォルダの下のファイルを、すべて並べる（node_modules は除く）。
 * @param dir 根からの道
 * @returns 根からの道の並び
 */
function listFiles(dir: string): string[] {
  const absolute = join(root, dir);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)))
    .filter((path) => !path.split("/").includes("node_modules"));
}

/** person の外のコードを探すフォルダ。 */
const CODE_DIRS = ["apps", "packages", "scripts", "tests", "e2e"];

/** コードのファイル。 */
const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/;

/** person の中（自分の crypto.ts を読んでよい）。 */
const PERSON_DIR = "apps/api/src/modules/person/";

/** 決まりの確かめのために、わざと person の crypto.ts を文字で書くファイル。 */
const ALLOWED_MENTIONS = new Set([
  "tests/lint/rules.test.ts",
  "tests/security/person-key-isolation.test.ts",
]);

/** 文字の中で person の crypto.ts を指す形（"../person/crypto.ts"・"…/person/./crypto.js" など）。 */
const PERSON_CRYPTO_SPECIFIER = /["'`][^"'`\n]*person\/(?:\.\/)*crypto(?:\.[cm]?[jt]sx?)?\/?["'`]/;

describe("人物メモの鍵を、手順と CI に持ちこまない（AD-35）", () => {
  const files = WATCHED_DIRS.flatMap(listFiles);

  it("見るフォルダにファイルがある（道を間違えて、何も見ずに通らない）", () => {
    expect(files.some((path) => path.startsWith("scripts/"))).toBe(true);
    expect(files.some((path) => path.startsWith(".github/"))).toBe(true);
  });

  it(`手順と CI に ${FORBIDDEN} の名前が出ない`, () => {
    const found = files.filter((path) =>
      readFileSync(join(root, path), "utf8").includes(FORBIDDEN),
    );
    expect(found).toEqual([]);
  });
});

describe("人物メモの中身を戻すファイルを、person の外から指さない（AD-35）", () => {
  const files = CODE_DIRS.flatMap(listFiles).filter(
    (path) =>
      CODE_FILE.test(path) &&
      !path.startsWith(PERSON_DIR) &&
      !path.split("/").includes("dist") &&
      !ALLOWED_MENTIONS.has(path),
  );

  it("探すファイルがある（道を間違えて、何も見ずに通らない）", () => {
    expect(files.some((path) => path.startsWith("apps/api/src/"))).toBe(true);
  });

  it("person の外のコードに、person の crypto.ts を指す文字がない（import()・require を含む）", () => {
    const found = files.filter((path) =>
      PERSON_CRYPTO_SPECIFIER.test(readFileSync(join(root, path), "utf8")),
    );
    expect(found).toEqual([]);
  });

  it("探す形は、拡張子の書きかえと「./」のはさみこみにも当たる", () => {
    for (const code of [
      'import("../person/crypto.ts")',
      'require("../../modules/person/crypto")',
      'from "../person/./crypto.js"',
    ]) {
      expect(PERSON_CRYPTO_SPECIFIER.test(code), code).toBe(true);
    }
    expect(PERSON_CRYPTO_SPECIFIER.test('from "./crypto.ts"')).toBe(false);
    expect(PERSON_CRYPTO_SPECIFIER.test('from "../person/index.ts"')).toBe(false);
  });
});

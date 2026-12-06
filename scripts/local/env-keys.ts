// pnpm local:keys（pnpm local:setup の始めにも流す）：手元の .env に、手元だけの鍵の束を作って書く（構成の決めごと AD-35）。
// コードに既定の鍵を持たないので、手元の鍵はここで作る。どの鍵を作るかは .env.example の印で決め、この手順には鍵の名前を書かない
// （手順に鍵の名前を持ちこまない決まり。tests/security/person-key-isolation.test.ts）。
// - 印：.env.example の「# local:setup が手元の鍵を作る」の行のすぐ下の「<名前>_KEYS=」。今の版は「<名前>_KEY_VERSION」。
// - .env の <名前>_KEYS が空か、ないときだけ作る（入っている鍵は書きかえない。何度流しても同じ）。
// - 鍵は {"1":"<32バイトの乱数の base64>"}、版は 1。本番とステージングの鍵は、ここでは作らない（Secret Manager に人が入れる）。
// 作った鍵の値は画面に出さない。
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseEnv } from "node:util";
import { REPO_ROOT } from "../security/repo-root.ts";

/** 鍵を作る印（.env.example の行）。 */
export const LOCAL_KEY_MARKER = "# local:setup が手元の鍵を作る";

/** 鍵の束の設定の形（<名前>_KEYS）。 */
const KEY_RING_LINE = /^([A-Z][A-Z0-9_]*)_KEYS=/;

/**
 * .env.example から、手元の鍵を作る鍵の束の名前の頭を集める。
 * @param example .env.example の中身
 * @returns 名前の頭（例 <名前>_KEYS の <名前>）の並び
 * @throws {Error} 印のすぐ下が <名前>_KEYS= でないとき
 */
export function markedKeyRings(example: string): string[] {
  const lines = example.split("\n");
  const names: string[] = [];
  lines.forEach((line, index) => {
    if (line.trim() !== LOCAL_KEY_MARKER) return;
    const match = KEY_RING_LINE.exec(lines[index + 1] ?? "");
    if (!match?.[1]) {
      throw new Error(
        `.env.example の ${index + 1} 行目の印のすぐ下に、<名前>_KEYS= の行を置いてください。`,
      );
    }
    names.push(match[1]);
  });
  return names;
}

/**
 * .env の1つの設定の値を書く（あれば行を書きかえ、なければ終わりに足す）。
 * @param env .env の中身
 * @param name 設定の名前
 * @param value 値（そのまま書く）
 * @returns 書いた中身
 */
function setValue(env: string, name: string, value: string): string {
  const line = new RegExp(`^${name}=.*$`, "m");
  if (line.test(env)) return env.replace(line, () => `${name}=${value}`);
  return `${env}${env === "" || env.endsWith("\n") ? "" : "\n"}${name}=${value}\n`;
}

/**
 * .env の1つの設定に値が入っているか（API と同じ Node の読み方で見る。「NAME= # メモ」は空）。
 * @param env .env の中身
 * @param name 設定の名前
 * @returns 空でない値があれば true
 */
function hasValue(env: string, name: string): boolean {
  return (parseEnv(env)[name]?.trim() ?? "") !== "";
}

/**
 * 印の付いた鍵の束のうち、.env で空のものに、手元の鍵を作って書く。
 * @param example .env.example の中身
 * @param env .env の中身
 * @param generateKey 32バイトの鍵の base64 を作る（テストで差しかえる）
 * @returns 書いた中身・作った鍵の束の名前・鍵の束はあるのに今の版が空の設定の名前（API が起動しないので知らせる）
 */
export function fillLocalKeys(
  example: string,
  env: string,
  generateKey: () => string = () => randomBytes(32).toString("base64"),
): { env: string; created: string[]; missingVersions: string[] } {
  let next = env;
  const created: string[] = [];
  const missingVersions: string[] = [];
  for (const name of markedKeyRings(example)) {
    if (hasValue(next, `${name}_KEYS`)) {
      if (!hasValue(next, `${name}_KEY_VERSION`)) missingVersions.push(`${name}_KEY_VERSION`);
      continue;
    }
    next = setValue(next, `${name}_KEYS`, `'${JSON.stringify({ "1": generateKey() })}'`);
    next = setValue(next, `${name}_KEY_VERSION`, "1");
    created.push(`${name}_KEYS`);
  }
  return { env: next, created, missingVersions };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const envPath = join(REPO_ROOT, ".env");
  if (!existsSync(envPath)) {
    console.error("先に .env を作ってください：cp .env.example .env");
    process.exitCode = 1;
  } else {
    const example = readFileSync(join(REPO_ROOT, ".env.example"), "utf8");
    const result = fillLocalKeys(example, readFileSync(envPath, "utf8"));
    if (result.created.length > 0) {
      writeFileSync(envPath, result.env);
      console.log(`.env に手元だけの鍵を作りました：${result.created.join("、")}`);
    } else {
      console.log("手元の鍵は、もう .env にあります。");
    }
    if (result.missingVersions.length > 0) {
      console.error(
        `.env の鍵の束に合わせて、今の鍵の版を入れてください：${result.missingVersions.join("、")}`,
      );
      process.exitCode = 1;
    }
  }
}

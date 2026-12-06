// 秘密の箱（構成の決めごと AD-18：業務を知らず、状態を持たない技術の道具）。外のサービスのトークンなどを DB に持つ前に包む。
// - AES-256-GCM（Web Crypto）。開けるときに同じ「ひもづけ」（AAD。例：記録の ID）が要るので、包んだ値を別の行へ写しても開けない
// - IV は包むたびに12バイトを新しく作る（使い回さない）
// - 鍵は版ごとの鍵の束（{"1":"<32バイトの base64>"}）。包むときは今の版を使い、開けるときは包んだ版を使う（鍵を替えても古い値を開ける）
// - 生の鍵（32バイトの base64。例：使う人ごとのデータの鍵）から、HKDF-SHA256 で用途ごとの箱（AES-256-GCM）と
//   鍵つきのハッシュ（HMAC-SHA256）を導く（構成の決めごと AD-35）。生の鍵をそのまま AES・HMAC の鍵にしない。
//   生の鍵を包むときは、上の秘密の箱の seal に base64 のまま渡す
// 業務の言葉やほかの包みを読まない（eslint.config.js で止める）。鍵・平文をエラーの文に入れない。

/** 鍵の束の形が合わない・今の版の鍵がない・包んだ版の鍵がないときのエラー（文に鍵の値を入れない）。 */
export class KeyRingError extends Error {
  /**
   * エラーを作る。
   * @param message 何が合わないか（日本語）
   */
  constructor(message: string) {
    super(message);
    this.name = "KeyRingError";
  }
}

/** 包んだ値（暗号文・IV・包んだ鍵の版）。DB にはこの3つを持つ。 */
export type SealedValue = {
  /** 暗号文（認証のしるしを含む） */
  ciphertext: Uint8Array;
  /** 包むたびに作る12バイト */
  iv: Uint8Array;
  /** 包んだ鍵の版 */
  keyVersion: number;
};

/** 秘密の箱。 */
export type SecretBox = {
  /** 今の鍵の版（包むときに使う） */
  readonly currentVersion: number;
  /**
   * 包む。
   * @param plaintext 包む値
   * @param binding ひもづけ（開けるときにも同じ値が要る）
   * @returns 包んだ値
   */
  seal(plaintext: string, binding: string): Promise<SealedValue>;
  /**
   * 開ける。
   * @param sealed 包んだ値
   * @param binding 包んだときのひもづけ
   * @returns もとの値
   * @throws {KeyRingError} 包んだ版の鍵がないとき
   * @throws {Error} ひもづけが違う・暗号文が書きかえられているとき（Web Crypto の OperationError）
   */
  open(sealed: SealedValue, binding: string): Promise<string>;
};

/** IV の長さ（バイト）。 */
const IV_BYTES = 12;

/** 鍵の長さ（バイト。AES-256）。 */
const KEY_BYTES = 32;

/** base64 の形。 */
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** HKDF の salt（RFC 5869 の既定と同じ、ハッシュの長さの0。生の鍵は乱数なので salt に頼らない）。 */
const HKDF_SALT = new Uint8Array(32);

/**
 * base64 をバイトにする。
 * @param value base64
 * @returns バイト（形が合わなければ null）
 */
function fromBase64(value: string): Uint8Array<ArrayBuffer> | null {
  if (!BASE64.test(value) || value.length % 4 !== 0) return null;
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/**
 * 鍵の束を読む。
 * @param keyRingJson 版ごとの鍵の JSON（{"1":"<32バイトの base64>"}）
 * @returns 版と鍵の組
 * @throws {KeyRingError} 形が合わないとき
 */
function parseKeyRing(keyRingJson: string): Map<number, Uint8Array<ArrayBuffer>> {
  let raw: unknown;
  try {
    raw = JSON.parse(keyRingJson);
  } catch {
    throw new KeyRingError('鍵の束は {"1":"<32バイトの base64>"} の形の JSON にしてください。');
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new KeyRingError('鍵の束は {"1":"<32バイトの base64>"} の形の JSON にしてください。');
  }
  const ring = new Map<number, Uint8Array<ArrayBuffer>>();
  for (const [version, value] of Object.entries(raw)) {
    const number = Number(version);
    if (!/^[1-9]\d{0,4}$/.test(version) || typeof value !== "string") {
      throw new KeyRingError(`鍵の版「${version}」は1以上の整数にし、鍵は文字で書いてください。`);
    }
    const bytes = fromBase64(value);
    if (!bytes || bytes.length !== KEY_BYTES) {
      throw new KeyRingError(
        `版 ${number} の鍵は、${KEY_BYTES}バイトを base64 にした文字にしてください。`,
      );
    }
    ring.set(number, bytes);
  }
  if (ring.size === 0) throw new KeyRingError("鍵の束に、鍵を1つ以上入れてください。");
  return ring;
}

/**
 * 鍵の束と今の版を確かめて、秘密の箱を作る（設定の確かめにも使う）。
 * @param keyRingJson 版ごとの鍵の JSON（{"1":"<32バイトの base64>"}）
 * @param currentVersion 今の鍵の版（包むときに使う）
 * @returns 秘密の箱
 * @throws {KeyRingError} 鍵の束の形が合わない・今の版の鍵がないとき
 */
export function createSecretBox(keyRingJson: string, currentVersion: number): SecretBox {
  const ring = parseKeyRing(keyRingJson);
  if (!ring.has(currentVersion)) {
    throw new KeyRingError(`今の鍵の版 ${currentVersion} が、鍵の束にありません。`);
  }
  const imported = new Map<number, Promise<CryptoKey>>();
  const encoder = new TextEncoder();

  /**
   * 版の鍵を読みこむ（1回だけ）。
   * @param version 鍵の版
   * @returns 鍵
   * @throws {KeyRingError} その版の鍵がないとき
   */
  const keyFor = (version: number): Promise<CryptoKey> => {
    const raw = ring.get(version);
    if (!raw) throw new KeyRingError(`鍵の版 ${version} が、鍵の束にありません。`);
    let key = imported.get(version);
    if (!key) {
      key = crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
      imported.set(version, key);
    }
    return key;
  };

  return {
    currentVersion,
    async seal(plaintext, binding) {
      const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
      const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(binding) },
        await keyFor(currentVersion),
        encoder.encode(plaintext),
      );
      return { ciphertext: new Uint8Array(ciphertext), iv, keyVersion: currentVersion };
    },
    async open(sealed, binding) {
      const plaintext = await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: new Uint8Array(sealed.iv),
          additionalData: encoder.encode(binding),
        },
        await keyFor(sealed.keyVersion),
        new Uint8Array(sealed.ciphertext),
      );
      return new TextDecoder().decode(plaintext);
    },
  };
}

/** 導いた箱で包んだ値（暗号文・IV）。版は持たない（生の鍵の版は、生の鍵を包んだ側が持つ）。 */
export type DerivedSealedValue = {
  /** 暗号文（認証のしるしを含む） */
  ciphertext: Uint8Array;
  /** 包むたびに作る12バイト */
  iv: Uint8Array;
};

/** 生の鍵から導いた、用途ごとの箱。 */
export type DerivedBox = {
  /**
   * 包む。
   * @param plaintext 包む値
   * @param binding ひもづけ（開けるときにも同じ値が要る）
   * @returns 包んだ値
   */
  seal(plaintext: string, binding: string): Promise<DerivedSealedValue>;
  /**
   * 開ける。
   * @param sealed 包んだ値
   * @param binding 包んだときのひもづけ
   * @returns もとの値
   * @throws {Error} ひもづけが違う・暗号文が書きかえられている・用途が違うとき（Web Crypto の OperationError）
   */
  open(sealed: DerivedSealedValue, binding: string): Promise<string>;
};

/** 生の鍵から導いた、用途ごとの鍵つきのハッシュ。 */
export type KeyedHash = {
  /**
   * 値の HMAC-SHA256 を作る（同じ鍵・同じ用途・同じ値なら、いつも同じ32バイト）。
   * @param value 値
   * @returns 32バイト
   */
  digest(value: string): Promise<Uint8Array>;
};

/**
 * 新しい生の鍵（32バイトの乱数）を作る。
 * @returns 32バイトの base64
 */
export function generateRawKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * 生の鍵と用途から、HKDF-SHA256 で鍵を導く。箱とハッシュで info の頭を分け、同じ用途の名前でも同じ鍵にしない。
 * @param rawKey 生の鍵（32バイトの base64）
 * @param info 導く鍵の名前（アルゴリズム:用途）
 * @param algorithm 導く鍵の使い方
 * @param usages 導く鍵でできること
 * @returns 導いた鍵
 * @throws {KeyRingError} 生の鍵の形が合わない・用途が空のとき
 */
async function deriveKey(
  rawKey: string,
  info: string,
  algorithm: Parameters<typeof crypto.subtle.deriveKey>[2],
  usages: Parameters<typeof crypto.subtle.deriveKey>[4],
): Promise<CryptoKey> {
  const bytes = fromBase64(rawKey);
  if (!bytes || bytes.length !== KEY_BYTES) {
    throw new KeyRingError(`生の鍵は、${KEY_BYTES}バイトを base64 にした文字にしてください。`);
  }
  const base = await crypto.subtle.importKey("raw", bytes, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: HKDF_SALT, info: new TextEncoder().encode(info) },
    base,
    algorithm,
    false,
    usages,
  );
}

/**
 * 用途の名前を確かめる。
 * @param purpose 用途の名前
 * @throws {KeyRingError} 空のとき
 */
function assertPurpose(purpose: string): void {
  if (purpose.length === 0) throw new KeyRingError("鍵を導く用途の名前を入れてください。");
}

/**
 * 生の鍵から、用途ごとの箱（AES-256-GCM）を導く。包むたびに IV を新しく作り、ひもづけ（AAD）を求める。
 * @param rawKey 生の鍵（32バイトの base64）
 * @param purpose 用途の名前（例 "person:v1:content"。用途が違えば、別の鍵になる）
 * @returns 導いた箱
 * @throws {KeyRingError} 生の鍵の形が合わない・用途が空のとき
 */
export async function deriveBox(rawKey: string, purpose: string): Promise<DerivedBox> {
  assertPurpose(purpose);
  const key = await deriveKey(rawKey, `aes-256-gcm:${purpose}`, { name: "AES-GCM", length: 256 }, [
    "encrypt",
    "decrypt",
  ]);
  const encoder = new TextEncoder();
  return {
    async seal(plaintext, binding) {
      const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
      const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(binding) },
        key,
        encoder.encode(plaintext),
      );
      return { ciphertext: new Uint8Array(ciphertext), iv };
    },
    async open(sealed, binding) {
      const plaintext = await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: new Uint8Array(sealed.iv),
          additionalData: encoder.encode(binding),
        },
        key,
        new Uint8Array(sealed.ciphertext),
      );
      return new TextDecoder().decode(plaintext);
    },
  };
}

/**
 * 生の鍵から、用途ごとの鍵つきのハッシュ（HMAC-SHA256）を導く（一意のための索引など）。
 * @param rawKey 生の鍵（32バイトの base64）
 * @param purpose 用途の名前（例 "person:v1:meeting-name"。用途が違えば、別の鍵になる）
 * @returns 導いたハッシュ
 * @throws {KeyRingError} 生の鍵の形が合わない・用途が空のとき
 */
export async function deriveKeyedHash(rawKey: string, purpose: string): Promise<KeyedHash> {
  assertPurpose(purpose);
  const key = await deriveKey(
    rawKey,
    `hmac-sha256:${purpose}`,
    { name: "HMAC", hash: "SHA-256", length: 256 },
    ["sign"],
  );
  const encoder = new TextEncoder();
  return {
    async digest(value) {
      return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
    },
  };
}

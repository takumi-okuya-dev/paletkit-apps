// クリップボードに文を写す（説明の材料の頼む文と、材料のコピー。reading-004）。
// http・アプリの中の画面などでは navigator.clipboard がないので、写せなければ false を返す（画面が知らせる）。

/**
 * 文をクリップボードに写す。
 * @param text 写す文
 * @returns 写せたら true
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!("clipboard" in navigator)) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

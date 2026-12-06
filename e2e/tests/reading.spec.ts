// 読書記録（reading-001）：ログインしていなければ「ログインしていません」。試験用のログインで、本を手で書いて足し（書名が空なら誤り）、
// GoodNotes の見本の PDF（架空の文）を端末の中で読んで確かめの画面から入れ、本の画面に章ごとに並ぶ。貼り付けで取りこみ、
// 同じ PDF を取りこみ直しても「新しいマーカー 0」。本棚・本を足す・取りこむ・確かめ・本の画面を、両方の幅で axe（WCAG 2.2 AA）・
// CSP（pdf.js の worker と CMap は自分のドメインから。CSP の違反がない）・横のスクロールで確かめる。
// reading-002：Kindle の見本の HTML（架空の文）を取りこみ（書名で新しい本を登録）、本棚で探して当たったマーカーへ移り、
// あとで調べるで「調べる」の行き先を確かめ、分かったことを書く。本棚の結果・本の画面・あとで調べるも axe で確かめる。
// reading-003：「気になる」で本を足し、本の画面で買う予定と買う所のリンクを入れ、本棚を状態と買ったかで絞る（道に入り、本を開いて戻っても同じ）。
// reading-004：頼む文を出し、決めた形の JSON を貼って確かめてから説明の材料を残し、候補からやってみることにして、カレンダーのリンクの中身を見て、
// 思い出す画面で「やった」を残す。説明の材料の画面・本の画面・思い出す画面も axe で確かめる。
// 書誌の検索は外の API を呼ぶので、ここでは使わない（窓口の結合のテストで、出口を差しかえて確かめる）。
// 読書記録のアプリは、台帳に行がない間は運営者だけに見える（AD-16）。始めに運営者として「公開」にし、終わりに「切」に戻す。
// DB は消さない（LINE のユーザー ID に幅と時刻を入れて、前の回と見分ける）。書名とマーカーの文は、どれも架空のもの。
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { APIRequest, Page } from "@playwright/test";
import { E2E_ORGANIZER_LINE_USER_ID, E2E_WEB_URL } from "../env.ts";
import { expectNoA11yViolations } from "../helpers/axe.ts";
import { collectCspViolations } from "../helpers/csp.ts";

/** 書く要求に付ける見出し（画面の源）。 */
const ORIGIN = { origin: E2E_WEB_URL };

/** GoodNotes の見本の PDF（架空の文・マーカー3つ・テキストボックス1つ）。 */
const SAMPLE_PDF = fileURLToPath(
  new URL(
    "../../apps/web/src/features/reading/import/__fixtures__/goodnotes-sample.pdf",
    import.meta.url,
  ),
);

/** Kindle の見本の書き出し（架空の文・ハイライト3つ・メモ1つ）。 */
const SAMPLE_KINDLE = fileURLToPath(
  new URL(
    "../../apps/web/src/features/reading/import/__fixtures__/kindle-ja.html",
    import.meta.url,
  ),
);

/**
 * ページが横に動かない（横のスクロールが出ない）ことを確かめる。
 * @param page Playwright の画面
 * @param label 失敗したときに出す、画面の名前
 */
async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${label} が横に動きます`).toBeLessThanOrEqual(0);
}

/**
 * 画面を確かめる（axe と横のスクロール）。
 * @param page Playwright の画面
 * @param label 画面の名前
 */
async function checkPage(page: Page, label: string): Promise<void> {
  await expectNoA11yViolations(page, label);
  await expectNoHorizontalScroll(page, label);
}

/**
 * 運営者として、読書記録のアプリの公開の状態を変える。
 * @param requests 要求の入れ物を作る道具（Playwright の request）
 * @param visibility 公開の状態
 */
async function setReadingVisibility(requests: APIRequest, visibility: "off" | "public") {
  const request = await requests.newContext({ baseURL: E2E_WEB_URL });
  try {
    const login = await request.post("/api/v1/auth/test-login", {
      data: { lineUserId: E2E_ORGANIZER_LINE_USER_ID, displayName: "E2E の運営者" },
      headers: ORIGIN,
    });
    expect(login.status()).toBe(200);
    const response = await request.put("/api/v1/suite/app-settings/reading", {
      data: { visibility },
      headers: ORIGIN,
    });
    expect(response.status()).toBe(200);
  } finally {
    await request.dispose();
  }
}

test.beforeAll(async ({ playwright }) => {
  await setReadingVisibility(playwright.request, "public");
});

test.afterAll(async ({ playwright }) => {
  await setReadingVisibility(playwright.request, "off");
});

test("ログインしていなければ、読書記録は「ログインしていません」を出す", async ({ page }) => {
  const readCspViolations = await collectCspViolations(page);
  await page.goto("/reading");
  await expect(page.getByRole("heading", { level: 1, name: "ログインしていません" })).toBeVisible();
  await checkPage(page, "読書記録（未ログイン）");
  expect(await readCspViolations()).toEqual([]);
});

test("本を足し、GoodNotes の PDF と貼り付けで取りこみ、本の画面で読み返す", async ({
  page,
}, testInfo) => {
  const readCspViolations = await collectCspViolations(page);
  const tag = testInfo.project.name === "mobile" ? "b2" : "b1";
  const lineUserId = `U${(tag + Date.now().toString(16)).padStart(32, "0")}`;
  const login = await page.request.post("/api/v1/auth/test-login", {
    data: { lineUserId, displayName: `読書記録を使う人（${testInfo.project.name}）` },
    headers: ORIGIN,
  });
  expect(login.status()).toBe(200);

  // 本棚（空）
  await page.goto("/reading");
  await expect(page.getByRole("heading", { level: 1, name: "本棚" })).toBeVisible();
  await expect(page.getByText(/まだ本がありません/u)).toBeVisible();
  await checkPage(page, "本棚（空）");

  // 本を足す（書名が空なら誤り）
  await page.getByRole("link", { name: "本を足す" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "本を足す" })).toBeVisible();
  await checkPage(page, "本を足す");
  await page.getByRole("button", { name: "本棚に足す" }).click();
  await expect(page.getByText("書名を入れてください。")).toBeVisible();
  await page.getByRole("textbox", { name: /書名/u }).fill("見本の本");
  await page.getByRole("textbox", { name: "この本で分かりたいこと" }).fill("見本の仕組み");
  await page.getByRole("button", { name: "本棚に足す" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "見本の本" })).toBeVisible();
  await expect(page.getByText("見本の仕組み")).toBeVisible();

  // GoodNotes の見本の PDF を取りこむ（端末の中で読む）
  await page.goto("/reading/import");
  await expect(page.getByRole("heading", { level: 1, name: "取りこむ" })).toBeVisible();
  await checkPage(page, "取りこむ");
  await page.getByLabel("ファイルを選ぶ").setInputFiles(SAMPLE_PDF);
  await expect(page.getByRole("heading", { level: 1, name: "読み取りました" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/マーカー 3・コメント 1/u)).toBeVisible();
  await page.getByRole("combobox", { name: "本" }).selectOption({ label: "見本の本" });
  await expect(page.getByText(/新しいマーカー 3/u)).toBeVisible();
  await checkPage(page, "確かめてから入れる");
  await page.getByRole("button", { name: "入れる", exact: true }).click();

  // 本の画面：章ごとに並ぶ
  await expect(page.getByRole("heading", { level: 1, name: "見本の本" })).toBeVisible();
  await expect(page.getByRole("region").first()).toBeVisible();
  await checkPage(page, "本の画面");

  // 同じ PDF を取りこみ直すと、新しいマーカーは 0
  await page.goto("/reading/import");
  await page.getByLabel("ファイルを選ぶ").setInputFiles(SAMPLE_PDF);
  await expect(page.getByRole("heading", { level: 1, name: "読み取りました" })).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole("combobox", { name: "本" }).selectOption({ label: "見本の本" });
  await expect(page.getByText(/新しいマーカー 0/u)).toBeVisible();
  await page.getByRole("link", { name: "やめる" }).click();

  // 貼り付けで取りこむ
  await page
    .getByRole("textbox", { name: "マーカーの文（1行に1つ）" })
    .fill("p.12 貼り付けた見本の文 // ? 分からない");
  await page.getByRole("button", { name: "確かめる" }).click();
  await page.getByRole("combobox", { name: "本" }).selectOption({ label: "見本の本" });
  await page.getByRole("button", { name: "入れる", exact: true }).click();
  const pasted = page.getByRole("listitem").filter({ hasText: "貼り付けた見本の文" });
  await expect(pasted).toBeVisible();
  // 「?」で始まるコメントには、あとで調べるの印が付く（印を外すボタンが出る）
  await expect(pasted.getByRole("button", { name: "印を外す" })).toBeVisible();

  // 本棚：マーカーの数
  await page.goto("/reading");
  await expect(page.getByRole("listitem", { name: "見本の本" })).toContainText("マーカー 4");
  await checkPage(page, "本棚");
  expect(await readCspViolations()).toEqual([]);
});

test("Kindle の書き出しを取りこみ、すべての本から探し、あとで調べるで分かったことを書く", async ({
  page,
}, testInfo) => {
  const readCspViolations = await collectCspViolations(page);
  const tag = testInfo.project.name === "mobile" ? "b4" : "b3";
  const lineUserId = `U${(tag + Date.now().toString(16)).padStart(32, "0")}`;
  const login = await page.request.post("/api/v1/auth/test-login", {
    data: { lineUserId, displayName: `Kindle で読む人（${testInfo.project.name}）` },
    headers: ORIGIN,
  });
  expect(login.status()).toBe(200);

  // Kindle の見本の HTML を取りこむ（書名が同じ本がないので、書名を入れた「新しく登録する」になる）
  await page.goto("/reading/import");
  await page.getByLabel("ファイルを選ぶ").setInputFiles(SAMPLE_KINDLE);
  await expect(page.getByRole("heading", { level: 1, name: "読み取りました" })).toBeVisible();
  await expect(page.getByText(/マーカー 3・コメント 1・「\?」 1/u)).toBeVisible();
  await expect(page.getByText(/「…」で終わるマーカーが1件あります/u)).toBeVisible();
  await expect(page.getByRole("textbox", { name: /新しく登録する本の書名/u })).toHaveValue(
    "見本のネットワーク入門",
  );
  await checkPage(page, "確かめてから入れる（Kindle）");
  await page.getByRole("button", { name: "入れる", exact: true }).click();

  // 本の画面：マーカーのある章
  await expect(
    page.getByRole("heading", { level: 1, name: "見本のネットワーク入門" }),
  ).toBeVisible();
  await page.getByText("マーカーのある章（2）").click();
  await page.getByRole("button", { name: "2章　サービス" }).click();
  await expect(page.getByRole("heading", { level: 2, name: /^2章\s*サービス/u })).toBeFocused();
  await checkPage(page, "本の画面（Kindle）");

  // 本棚で探す：大文字で探しても当たり、押すとそのマーカーへ移る
  await page.goto("/reading");
  await page.getByRole("searchbox", { name: "探す言葉" }).fill("BRIDGE");
  await page.getByRole("button", { name: "探す" }).click();
  await expect(page.getByRole("heading", { name: "探した結果（1冊・1件）" })).toBeVisible();
  expect(page.url()).not.toContain("BRIDGE");
  await checkPage(page, "本棚（探した結果）");
  await page.getByRole("link", { name: /コメント：.*bridge/u }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "見本のネットワーク入門" }),
  ).toBeVisible();
  await expect(page.locator("li[id^='marker-']:focus")).toContainText(
    "Pod には1つずつ見本の IP が付く。",
  );

  // あとで調べる：調べる先の URL と、分かったことを書く
  await page.goto("/reading/questions");
  await expect(page.getByRole("heading", { level: 1, name: "あとで調べる" })).toBeVisible();
  const research = page.getByRole("link", { name: /ChatGPT で調べる/u });
  await expect(research).toHaveAttribute("href", /^https:\/\/chatgpt\.com\/\?q=/u);
  await expect(research).toHaveAttribute("target", "_blank");
  await checkPage(page, "あとで調べる");
  await page.getByRole("button", { name: "分かったことを書く" }).click();
  await page.getByRole("textbox", { name: "分かったこと" }).fill("見本の分かったこと");
  await page.getByRole("button", { name: "調べた" }).click();
  await expect(page.getByText("調べ終えたもの（1件）")).toBeVisible();
  await expect(page.getByText("調べていないものはありません。")).toBeVisible();
  expect(await readCspViolations()).toEqual([]);
});

test("気になる本を足し、買う予定と買う所のリンクを入れ、本棚を状態と買ったかで絞る", async ({
  page,
}, testInfo) => {
  const readCspViolations = await collectCspViolations(page);
  const tag = testInfo.project.name === "mobile" ? "b6" : "b5";
  const lineUserId = `U${(tag + Date.now().toString(16)).padStart(32, "0")}`;
  const login = await page.request.post("/api/v1/auth/test-login", {
    data: { lineUserId, displayName: `本を買う人（${testInfo.project.name}）` },
    headers: ORIGIN,
  });
  expect(login.status()).toBe(200);

  // 読んでいる途中の本と、気になる本を足す
  await page.goto("/reading/books/new");
  await page.getByRole("textbox", { name: /書名/u }).fill("途中の見本の本");
  await page.getByRole("button", { name: "本棚に足す" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "途中の見本の本" })).toBeVisible();
  await page.goto("/reading/books/new");
  await page
    .getByRole("radiogroup", { name: "状態" })
    .getByRole("radio", { name: "気になる" })
    .click();
  await page.getByRole("textbox", { name: /書名/u }).fill("気になる見本の本");
  await page.getByRole("button", { name: "本棚に足す" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "気になる見本の本" })).toBeVisible();
  await expect(
    page.getByText("まだマーカーがありません。読み始めたら取りこめます。"),
  ).toBeVisible();

  // 買う予定にして、買う所のリンクを貼る
  const purchase = page.getByRole("region", { name: "買う所" });
  await purchase.getByRole("radio", { name: "買う予定" }).click();
  await expect(purchase.getByRole("radio", { name: "買う予定" })).toBeChecked();
  await purchase.getByRole("button", { name: "リンクを貼る" }).click();
  await purchase
    .getByRole("textbox", { name: "買う所のリンク" })
    .fill("https://shop.example.com/books/0000000000");
  await purchase.getByRole("button", { name: "保存" }).click();
  const open = purchase.getByRole("link", { name: /買う所を開く（shop\.example\.com）/u });
  await expect(open).toHaveAttribute("href", "https://shop.example.com/books/0000000000");
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", "noopener noreferrer");
  await checkPage(page, "本の画面（買う所）");

  // 本棚：状態で絞ると道に入り、本を開いて戻っても同じ絞りこみ
  await page.goto("/reading");
  await expect(page.getByRole("heading", { name: "すべての本（2冊）" })).toBeVisible();
  await page
    .getByRole("radiogroup", { name: "状態で絞る" })
    .getByRole("radio", { name: "気になる（1）" })
    .click();
  await expect(page).toHaveURL(/[?&]status=interested/u);
  await expect(page.getByRole("heading", { name: "気になるの本（1冊）" })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "途中の見本の本" })).toHaveCount(0);
  await checkPage(page, "本棚（絞りこみ）");
  await page.getByRole("link", { name: "気になる見本の本" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "気になる見本の本" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "気になるの本（1冊）" })).toBeVisible();

  // 買ったかで絞る（状態の絞りこみを「すべて」に戻してから）
  await page
    .getByRole("radiogroup", { name: "状態で絞る" })
    .getByRole("radio", { name: /^すべて/u })
    .click();
  await page
    .getByRole("radiogroup", { name: "買ったかで絞る" })
    .getByRole("radio", { name: "買う予定（1）" })
    .click();
  await expect(page).toHaveURL(/[?&]purchase=planned/u);
  await expect(page.getByRole("listitem", { name: "気になる見本の本" })).toContainText("買う予定");
  expect(await readCspViolations()).toEqual([]);
});

test("説明の材料を AI の答えで作り、やってみることをカレンダーに入れ、思い出す画面で結果を残す", async ({
  page,
}, testInfo) => {
  const readCspViolations = await collectCspViolations(page);
  const tag = testInfo.project.name === "mobile" ? "b8" : "b7";
  const lineUserId = `U${(tag + Date.now().toString(16)).padStart(32, "0")}`;
  const login = await page.request.post("/api/v1/auth/test-login", {
    data: { lineUserId, displayName: `話す人（${testInfo.project.name}）` },
    headers: ORIGIN,
  });
  expect(login.status()).toBe(200);

  // 本とマーカーを窓口で用意する（取りこみの画面は、ほかのテストで確かめている）
  const created = await page.request.post("/api/v1/reading/books", {
    data: { title: "話す見本の本", catalogSource: "manual", want: "仕組みを人に話せるようになる" },
    headers: ORIGIN,
  });
  expect(created.status()).toBe(201);
  const book = (await created.json()) as { id: string };
  const imported = await page.request.post(`/api/v1/reading/books/${book.id}/markers/import`, {
    data: {
      source: "paste",
      markers: [
        {
          text: "見本の仕組みは三つの層でできている",
          comment: "大事",
          page: 12,
          position: 1_200_001,
          question: false,
        },
        { text: "見本の層は下から順に働く", page: 20, position: 2_000_001, question: false },
      ],
    },
    headers: ORIGIN,
  });
  expect(imported.status()).toBe(200);

  // 本の画面から、説明の材料を作る
  await page.goto(`/reading/books/${book.id}`);
  await page.getByRole("link", { name: "説明の材料を作る" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "説明の材料を作る" })).toBeVisible();
  await expect(page.getByText(/マーカー 2件を入れました/u)).toBeVisible();
  await page.getByText("頼む文を見る").click();
  await expect(page.getByRole("textbox", { name: "頼む文" })).toHaveValue(/話す見本の本/u);
  await checkPage(page, "説明の材料を作る");

  // 決めた形の JSON を貼って読み取り、確かめて残す
  const answer = {
    heading: "見本の仕組みを話す",
    points: [
      { text: "三つの層で考える", quote: "三つの層でできている", location: "p.12" },
      { text: "下から順に働く", quote: "本にない見本の文", location: null },
      { text: "層ごとに役目がある" },
    ],
    example: "朝の会議で、層ごとに話す",
    tryIdeas: ["朝の会議で層ごとに話す"],
  };
  await page
    .getByRole("textbox", { name: /AI の答え/u })
    .fill(`答えです。\n\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``);
  await page.getByRole("button", { name: "読み取る" }).click();
  await expect(page.getByRole("heading", { name: "3. 確かめて残す" })).toBeVisible();
  await expect(page.getByText("自分のマーカーに見つからない引用")).toHaveCount(1);
  await checkPage(page, "説明の材料（確かめる）");
  await page.getByRole("button", { name: "残す" }).click();

  // 本の画面の上に出る。候補をやってみることにする
  await expect(page.getByRole("heading", { level: 1, name: "話す見本の本" })).toBeVisible();
  await expect(page.getByText("見本の仕組みを話す")).toBeVisible();
  await page.getByText(/全部を見る/u).click();
  await page.getByRole("button", { name: "やってみることにする" }).click();
  const tries = page.getByRole("region", { name: "やってみること" });
  await expect(tries.getByText("朝の会議で層ごとに話す")).toBeVisible();
  const calendar = tries.getByRole("link", { name: /Google カレンダーに入れる/u });
  await expect(calendar).toHaveAttribute("target", "_blank");
  const calendarUrl = new URL((await calendar.getAttribute("href")) ?? "");
  expect(calendarUrl.searchParams.get("text")).toBe("やってみる：朝の会議で層ごとに話す");
  const details = calendarUrl.searchParams.get("details") ?? "";
  expect(details).toContain(`/reading/books/${book.id}/remember`);
  await checkPage(page, "本の画面（説明の材料とやってみること）");

  // カレンダーの説明のリンクから思い出す画面を開き、「やった」を残す
  const rememberUrl = /思い出す：(\S+)/u.exec(details)?.[1] ?? "";
  await page.goto(rememberUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: "思い出す：話す見本の本" }),
  ).toBeVisible();
  await expect(page.getByText("見本の仕組みは三つの層でできている")).toBeVisible();
  await checkPage(page, "思い出す");
  await page
    .getByRole("group", { name: "結果を残す" })
    .getByRole("button", { name: "やった" })
    .click();
  await page.getByRole("textbox", { name: "一言（なくてもよい）" }).fill("会議が短くなった");
  await page.getByRole("button", { name: "残す" }).click();
  await expect(page.getByText("結果を残したもの（1）")).toBeVisible();
  expect(await readCspViolations()).toEqual([]);
});

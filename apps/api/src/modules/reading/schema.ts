// 読書記録の領域の表（docs/apps/reading.md・specs/reading/001-bookshelf-import〜004-explain-try の data-model.md）。reading の領域だけが読み書きする（AD-3・AD-32）。
// 主キーは uuid（uuidv7()）、時刻は timestamptz（docs/rules/coding.md 6-4）。表の名前は reading_ で始める（AD-15）。
// 持ち主（使う人）の account を指す外部キーは CASCADE（AD-7・AD-19）。退会の前の手順は持たない（account と同じトランザクションで消える）。
// マーカーは、持ち主を含む複合の外部キーで本を指し、持ち主の違う本にマーカーを付けさせない（research R11）。
// 長さと選択肢の CHECK は約束（@workspace/contracts/reading）と同じ値を文字で書く（DB の変更の SQL に値を埋めるため。
// sql.raw は使わない）。食い違いは schema.test.ts が見張る。字は char_length（コードポイント）で数える。
// 読む場所（sources）の重なりは CHECK では書けないので、約束（zod）で止める（DB は選択肢の中で3つまで）。
// ほかの領域の index.ts（道の定義を含む）を読むので、先に @hono/zod-openapi を読む（drizzle-kit がこの順で読むため）。
import "@hono/zod-openapi";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { primaryId, timestamps, timestamptz } from "../../kernel/columns.ts";
import { accountTable } from "../account/index.ts";

/** 本（最上位の記録。使う人の account で持つ。AD-19・AD-32）。同じ本を2冊持ってもよい（まとめるのは使う人。FR-008）。 */
export const readingBook = pgTable(
  "reading_book",
  {
    id: primaryId(),
    /** 持ち主（使う人。消すと本も消える） */
    ownerAccountId: uuid("owner_account_id")
      .notNull()
      .references(() => accountTable.id, { onDelete: "cascade" }),
    /** 書名 */
    title: text("title").notNull(),
    /** 著者 */
    author: text("author"),
    /** ISBN（13桁の数字。10桁は13桁に直して持つ） */
    isbn: text("isbn"),
    /** 書影の URL（openBD の書影の置き場所だけ。AD-33） */
    coverUrl: text("cover_url"),
    /** 書誌の出どころ（ndl・openbd・manual。作ったあと変えない。約束の READING_CATALOG_SOURCES） */
    catalogSource: text("catalog_source").notNull(),
    /** 分かりたいこと（PRD FR-R2） */
    want: text("want"),
    /** 状態（reading・to_read・interested・finished・dropped。約束の READING_BOOK_STATUSES。reading-003 で5つにした） */
    status: text("status").notNull().default("reading"),
    /** 読む場所（kindle・goodnotes・other の重ならない組。約束の READING_SOURCES） */
    sources: text("sources")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** 買ったかどうか（none・planned・bought。約束の READING_PURCHASE_STATUSES。状態とは別の軸。reading-003） */
    purchaseStatus: text("purchase_status").notNull().default("none"),
    /** 買う所のリンク（利用者が貼った https:// の URL。PaletKit は書きかえない。ログに出さない。reading-003） */
    purchaseUrl: text("purchase_url"),
    /** 最後に取りこんだ時刻（取りこみの束を受けるたびに新しくする。本棚の並び。FR-007） */
    lastImportedAt: timestamptz("last_imported_at"),
    ...timestamps(),
  },
  (table) => [
    unique("reading_book_id_owner_unique").on(table.id, table.ownerAccountId),
    index("reading_book_owner_shelf_idx").on(
      table.ownerAccountId,
      table.status,
      table.lastImportedAt.desc().nullsLast(),
      table.createdAt.desc(),
    ),
    check("reading_book_title_check", sql`char_length(${table.title}) between 1 and 300`),
    check("reading_book_author_check", sql`char_length(${table.author}) between 1 and 300`),
    check("reading_book_isbn_check", sql`${table.isbn} ~ '^[0-9]{13}$'`),
    check(
      "reading_book_cover_url_check",
      sql`left(${table.coverUrl}, 24) = 'https://cover.openbd.jp/' and char_length(${table.coverUrl}) <= 300`,
    ),
    check(
      "reading_book_catalog_source_check",
      sql`${table.catalogSource} in ('ndl', 'openbd', 'manual')`,
    ),
    check("reading_book_want_check", sql`char_length(${table.want}) between 1 and 500`),
    check(
      "reading_book_status_check",
      sql`${table.status} in ('reading', 'to_read', 'interested', 'finished', 'dropped')`,
    ),
    check(
      "reading_book_purchase_status_check",
      sql`${table.purchaseStatus} in ('none', 'planned', 'bought')`,
    ),
    check(
      "reading_book_purchase_url_check",
      sql`left(${table.purchaseUrl}, 8) = 'https://' and char_length(${table.purchaseUrl}) <= 2000`,
    ),
    check(
      "reading_book_sources_check",
      sql`${table.sources} <@ array['kindle', 'goodnotes', 'other']::text[] and cardinality(${table.sources}) <= 3`,
    ),
  ],
);

/**
 * マーカー（本の中で使う人が引いた1か所。コメントだけのものもある）。
 * 取りこみ直しで重ならないよう、重なりを見分ける鍵（API が作る SHA-256）で本ごとに一意にする（AD-32・research R3）。
 * 消したマーカーは行を残して deleted_at を入れる（取りこみ直しで戻さないため。research R4）。
 */
export const readingMarker = pgTable(
  "reading_marker",
  {
    id: primaryId(),
    /** 本 */
    bookId: uuid("book_id").notNull(),
    /** 持ち主（本と同じ。消すとマーカーも消える） */
    ownerAccountId: uuid("owner_account_id")
      .notNull()
      .references(() => accountTable.id, { onDelete: "cascade" }),
    /** どこから取りこんだか（goodnotes・kindle・paste。約束の READING_MARKER_SOURCES） */
    source: text("source").notNull(),
    /** 章の名前 */
    chapter: text("chapter"),
    /** ページ */
    page: integer("page"),
    /** 位置（Kindle の位置。reading-002） */
    location: integer("location"),
    /** 本の中の並びの番号（画面が作る。ページ × 100,000 ＋ ページの中の上からの順） */
    position: bigint("position", { mode: "number" }).notNull(),
    /** マーカーの文（空はコメントだけのもの） */
    text: text("text").notNull().default(""),
    /** コメント */
    comment: text("comment"),
    /** コメントを読書記録で直したか（直したら取りこみ直しで上書きしない。research R4） */
    commentEdited: boolean("comment_edited").notNull().default(false),
    /** あとで調べる（? の印。PRD FR-R11） */
    question: boolean("question").notNull().default(false),
    /** ? の印を画面で付け外したか（付け外したら取りこみ直しで上書きしない。research R4） */
    questionEdited: boolean("question_edited").notNull().default(false),
    /** 重なりを見分ける鍵（そろえた文とページか位置の SHA-256。API が作る。research R3） */
    dedupeKey: char("dedupe_key", { length: 64 }).notNull(),
    /** 分かったこと（あとで調べた結果。取りこみ直しで変えない。reading-002 の research R6） */
    learned: text("learned"),
    /** 調べた時刻（learned を入れたら今、消したら null。learned と組で持つ） */
    researchedAt: timestamptz("researched_at"),
    /** 最後に思い出す画面で見せた時刻（null は見せていない。取りこみ直しで変えない。reading-004 の research R9） */
    remindedAt: timestamptz("reminded_at"),
    /** 消した時刻（消したマーカーは一覧に出さず、取りこみ直しでも戻さない） */
    deletedAt: timestamptz("deleted_at"),
    ...timestamps(),
  },
  (table) => [
    foreignKey({
      name: "reading_marker_book_fk",
      columns: [table.bookId, table.ownerAccountId],
      foreignColumns: [readingBook.id, readingBook.ownerAccountId],
    }).onDelete("cascade"),
    unique("reading_marker_book_dedupe_key_unique").on(table.bookId, table.dedupeKey),
    index("reading_marker_book_position_idx").on(table.bookId, table.deletedAt, table.position),
    index("reading_marker_owner_idx").on(table.ownerAccountId),
    index("reading_marker_owner_question_idx").on(
      table.ownerAccountId,
      table.question,
      table.researchedAt,
    ),
    check("reading_marker_source_check", sql`${table.source} in ('goodnotes', 'kindle', 'paste')`),
    check("reading_marker_chapter_check", sql`char_length(${table.chapter}) between 1 and 200`),
    check("reading_marker_page_check", sql`${table.page} >= 1`),
    check("reading_marker_location_check", sql`${table.location} >= 1`),
    check("reading_marker_text_check", sql`char_length(${table.text}) <= 4000`),
    check("reading_marker_comment_check", sql`char_length(${table.comment}) between 1 and 4000`),
    check(
      "reading_marker_text_or_comment_check",
      sql`${table.text} <> '' or ${table.comment} is not null`,
    ),
    check("reading_marker_dedupe_key_check", sql`${table.dedupeKey} ~ '^[0-9a-f]{64}$'`),
    check("reading_marker_learned_check", sql`char_length(${table.learned}) between 1 and 2000`),
    check(
      "reading_marker_researched_check",
      sql`(${table.learned} is null) = (${table.researchedAt} is null)`,
    ),
  ],
);

/** 説明の材料の要点の1つ（中身の字数は約束の ExplanationPoint で確かめる。DB は配列の数と全体の大きさだけ止める）。 */
type ExplanationPointRow = { text: string; quote: string | null; location: string | null };

/**
 * 説明の材料（本に1つ。PRD FR-R22。reading-004 の research R1）。
 * 要点は jsonb の配列、やってみることの候補は text[] に持つ（要点だけで探したり並べたりしないため）。
 */
export const readingExplanation = pgTable(
  "reading_explanation",
  {
    id: primaryId(),
    /** 本（1冊に1つ） */
    bookId: uuid("book_id").notNull(),
    /** 持ち主（本と同じ。消すと材料も消える） */
    ownerAccountId: uuid("owner_account_id")
      .notNull()
      .references(() => accountTable.id, { onDelete: "cascade" }),
    /** 見出し（分かりたいこと） */
    heading: text("heading").notNull(),
    /** 要点（3〜5個。{ text, quote, location }） */
    points: jsonb("points").$type<ExplanationPointRow[]>().notNull(),
    /** 話すときの例 */
    example: text("example").notNull(),
    /** やってみることの候補（1〜3個） */
    tryIdeas: text("try_ideas").array().notNull(),
    /** 作った形（ai・manual。約束の READING_EXPLANATION_ORIGINS。最後に残したときの形） */
    origin: text("origin").notNull(),
    ...timestamps(),
  },
  (table) => [
    foreignKey({
      name: "reading_explanation_book_fk",
      columns: [table.bookId, table.ownerAccountId],
      foreignColumns: [readingBook.id, readingBook.ownerAccountId],
    }).onDelete("cascade"),
    unique("reading_explanation_book_unique").on(table.bookId),
    index("reading_explanation_owner_idx").on(table.ownerAccountId),
    check(
      "reading_explanation_heading_check",
      sql`char_length(${table.heading}) between 1 and 200`,
    ),
    check(
      "reading_explanation_points_check",
      sql`jsonb_typeof(${table.points}) = 'array' and jsonb_array_length(${table.points}) between 3 and 5 and octet_length(${table.points}::text) <= 32768`,
    ),
    check(
      "reading_explanation_example_check",
      sql`char_length(${table.example}) between 1 and 2000`,
    ),
    check(
      "reading_explanation_try_ideas_check",
      sql`cardinality(${table.tryIdeas}) between 1 and 3`,
    ),
    check("reading_explanation_origin_check", sql`${table.origin} in ('ai', 'manual')`),
  ],
);

/**
 * やってみること（本に複数。PRD FR-R24・FR-R27。reading-004 の research R6）。
 * 結果を待つもの（結果なしか not_yet）は1冊に3つまで。足すときに API が本の行を押さえて数える（DB では止めない）。
 */
export const readingTry = pgTable(
  "reading_try",
  {
    id: primaryId(),
    /** 本 */
    bookId: uuid("book_id").notNull(),
    /** 持ち主（本と同じ。消すとやってみることも消える） */
    ownerAccountId: uuid("owner_account_id")
      .notNull()
      .references(() => accountTable.id, { onDelete: "cascade" }),
    /** やってみること */
    text: text("text").notNull(),
    /** 予定の日時 */
    scheduledAt: timestamptz("scheduled_at").notNull(),
    /** 結果（null・done・not_yet・dropped。約束の READING_TRY_RESULTS） */
    result: text("result"),
    /** 結果の一言（結果があるときだけ） */
    resultNote: text("result_note"),
    /** 結果を残した時刻（結果と組で持つ） */
    resultAt: timestamptz("result_at"),
    ...timestamps(),
  },
  (table) => [
    foreignKey({
      name: "reading_try_book_fk",
      columns: [table.bookId, table.ownerAccountId],
      foreignColumns: [readingBook.id, readingBook.ownerAccountId],
    }).onDelete("cascade"),
    index("reading_try_book_scheduled_idx").on(table.bookId, table.scheduledAt),
    index("reading_try_owner_idx").on(table.ownerAccountId),
    check("reading_try_text_check", sql`char_length(${table.text}) between 1 and 200`),
    check("reading_try_result_value_check", sql`${table.result} in ('done', 'not_yet', 'dropped')`),
    check("reading_try_result_check", sql`(${table.result} is null) = (${table.resultAt} is null)`),
    check(
      "reading_try_note_check",
      sql`${table.resultNote} is null or (${table.result} is not null and char_length(${table.resultNote}) between 1 and 500)`,
    ),
  ],
);

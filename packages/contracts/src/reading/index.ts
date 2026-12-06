// 読書記録（reading）の約束の入口。ほかからは @workspace/contracts/reading として読む。
export {
  READING_BOOK_LIMITS,
  READING_EXPLANATION_LIMITS,
  READING_IMPORT_LIMITS,
  READING_MARKER_LIMITS,
  READING_SEARCH_LIMITS,
  READING_TRY_LIMITS,
  countChars,
} from "./limits.ts";
export {
  READING_BOOK_STATUSES,
  READING_BOOK_STATUS_LABELS,
  READING_CATALOG_SOURCES,
  READING_COVER_URL_PREFIX,
  READING_EXPLANATION_ORIGINS,
  READING_MARKER_SOURCES,
  READING_PURCHASE_STATUSES,
  READING_PURCHASE_STATUS_LABELS,
  READING_SOURCES,
  READING_SOURCE_LABELS,
  READING_TRY_RESULTS,
  READING_TRY_RESULT_LABELS,
} from "./options.ts";
export type {
  ReadingBookStatus,
  ReadingCatalogSource,
  ReadingExplanationOrigin,
  ReadingMarkerSource,
  ReadingPurchaseStatus,
  ReadingSource,
  ReadingTryResult,
} from "./options.ts";
export { READING_ERRORS } from "./errors.ts";
export { toIsbn13 } from "./isbn.ts";
export { markerKey, markerKeySource, normalizeMarkerText } from "./marker-key.ts";
export type { MarkerKeyInput } from "./marker-key.ts";
export { isQuestionComment, parsePastedMarkers } from "./paste.ts";
export type { PasteResult, PastedMarker } from "./paste.ts";
export {
  BookCreateInput,
  BookList,
  BookMergeInput,
  BookSummary,
  BookUpdateInput,
  CoverUrlInput,
  IsbnInput,
  PurchaseUrlInput,
  SourcesInput,
} from "./book.ts";
export {
  Book,
  BookMergeResult,
  Marker,
  MarkerImportInput,
  MarkerImportItem,
  MarkerImportResult,
  MarkerKeyList,
  MarkerUpdateInput,
} from "./marker.ts";
export { CatalogItem, CatalogResult, CatalogSearchInput } from "./catalog.ts";
export { findMatches, normalizeForSearch } from "./search.ts";
export type { SearchMatch } from "./search.ts";
export {
  RESEARCH_TARGETS,
  RESEARCH_TARGET_KEYS,
  RESEARCH_URL_MAX,
  buildResearchPrompt,
  researchUrl,
} from "./research-prompt.ts";
export type { ResearchInput, ResearchTarget } from "./research-prompt.ts";
export {
  READING_SEARCH_FIELDS,
  SearchBookResult,
  SearchHit,
  SearchInput,
  SearchResult,
} from "./search-result.ts";
export type { ReadingSearchField } from "./search-result.ts";
export { QuestionItem, QuestionList } from "./question.ts";
export {
  Explanation,
  ExplanationDraft,
  ExplanationInput,
  ExplanationParseInput,
  ExplanationPoint,
} from "./explanation.ts";
export {
  buildExplanationPrompt,
  explanationToText,
  parseExplanationAnswer,
  quoteInMarkers,
} from "./explanation-prompt.ts";
export type {
  ExplanationAnswerError,
  ExplanationAnswerResult,
  ExplanationPrompt,
  ExplanationPromptBook,
  ExplanationPromptMarker,
} from "./explanation-prompt.ts";
export {
  TRY_DEFAULT_DAYS,
  TRY_DEFAULT_HOUR_JST,
  Try,
  TryCreateInput,
  TryUpdateInput,
  defaultTryTime,
  isOpenTry,
} from "./try.ts";
export { REMEMBER_MARKER_COUNT, RememberResult } from "./remember.ts";

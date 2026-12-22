// Public entry of the exports module: files to download (Word now; PDF and an
// e-book later) built from the data of the site, never from text of its own.
// Building the files is in "@/modules/exports/server".
export type { Block, CitedWork, DocumentMeta, Inline, PdfInfo } from "./export.types";
export { isArabic, paragraphs, splitArabic } from "./export.inline";
export { encyclopediaBlocks, type EncyclopediaData } from "./encyclopedia.blocks";
export { topicBlocks } from "./topic.blocks";
export { DownloadLink, PdfLink, WholeDownload } from "./components/download-link";

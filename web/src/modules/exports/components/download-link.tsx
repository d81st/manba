import { FileDown } from "lucide-react";
import { activeLocale, getMessages } from "@/shared/i18n";
import type { PdfInfo } from "../export.types";

// A link to a file built by the site. The server answers «save as a file»
// (Content-Disposition), so the browser keeps the page and saves the file.
export function DownloadLink({ href, label, hint }: { href: string; label: string; hint: string }) {
  return (
    <a
      href={href}
      title={hint}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border bg-card px-3 text-sm no-underline shadow-sm hover:bg-accent print:hidden"
    >
      <FileDown className="size-4" aria-hidden />
      {label}
    </a>
  );
}

// A ready PDF file with its size and the day it was printed.
export function PdfLink({ href, label, file }: { href: string; label: string; file: PdfInfo }) {
  const t = getMessages().exports;
  const format = (options: Intl.NumberFormatOptions) => new Intl.NumberFormat(activeLocale(), options);
  const size = format({ maximumFractionDigits: 1 }).format(Math.max(file.size / 1048576, 0.1));
  const built = new Intl.DateTimeFormat(activeLocale(), { dateStyle: "long" }).format(file.builtAt);
  return <DownloadLink href={href} label={`${label} · ${size} ${t.megabytes}`} hint={`${t.pdfHint} ${built}.`} />;
}

// «Энциклопедия целиком», with a word on the wait: the first build of
// Word or EPUB after a change takes a while, and the page does not change meanwhile. "pdf" is
// the link to the ready PDF, when there is one.
export function WholeDownload({ pdf }: { pdf?: React.ReactNode }) {
  const t = getMessages().exports;
  return (
    <div className="mt-4 space-y-1 print:hidden">
      <div className="flex flex-wrap gap-2">
        <DownloadLink href="/encyclopedia/word" label={t.whole} hint={t.wholeHint} />
        {pdf}
        <DownloadLink href="/encyclopedia/epub" label={t.wholeEpub} hint={t.epubHint} />
      </div>
      <p className="max-w-3xl text-xs text-muted-foreground">{t.wholeWait}</p>
    </div>
  );
}

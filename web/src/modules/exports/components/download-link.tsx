import { FileDown } from "lucide-react";
import { getMessages } from "@/shared/i18n";

// A link to a file built by the site. The server answers «save as a file»
// (Content-Disposition), so the browser keeps the page and saves the file.
export function DownloadLink({ href, label, hint }: { href: string; label: string; hint: string }) {
  return (
    <a
      href={href}
      title={hint}
      className="inline-flex min-h-11 shrink-0 items-center self-start gap-2 rounded-md border bg-card px-3 text-sm no-underline shadow-sm hover:bg-accent print:hidden"
    >
      <FileDown className="size-4" aria-hidden />
      {label}
    </a>
  );
}

// «Энциклопедия целиком», with a word on the wait: the first build after a
// change takes a while, and the page does not change meanwhile.
export function WholeDownload() {
  const t = getMessages().exports;
  return (
    <div className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3 print:hidden">
      <DownloadLink href="/encyclopedia/word" label={t.whole} hint={t.wholeHint} />
      <span className="max-w-xl text-xs text-muted-foreground">{t.wholeWait}</span>
    </div>
  );
}

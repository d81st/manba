import { FileDown } from "lucide-react";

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

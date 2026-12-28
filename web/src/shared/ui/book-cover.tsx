import Link from "next/link";
import { starPath } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";

// Bindings of different colors, by the place on the shelf: the color says
// nothing about a book, its side or its rank (app/globals.css).
const BINDINGS = [1, 6, 3, 5, 4, 2];

// Books standing on shelves: the cover with the Arabic title, the title and a
// note under it.
export function BookShelf({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-y-6 min-[30rem]:grid-cols-3 lg:grid-cols-5", className)}>{children}</ul>;
}

export function BookOnShelf({ href, title, titleAr, note, place }: { href: string; title: string; titleAr: string; note?: string; place: number }) {
  return (
    <li>
      <Link href={href} className="group/book flex h-full flex-col text-foreground no-underline">
        <span className="shelf-board px-3 sm:px-4">
          <span className="book-cover" style={{ "--binding": `var(--binding-${BINDINGS[place % BINDINGS.length]})` } as React.CSSProperties}>
            <svg viewBox="0 0 60 60" aria-hidden className="absolute start-1/2 top-1/2 w-3/5 -translate-x-1/2 -translate-y-1/2 fill-none stroke-current opacity-20 rtl:translate-x-1/2">
              <path d={starPath(30, 30, 28)} />
              <path d={starPath(30, 30, 20)} />
            </svg>
            <span className={cn("ar relative text-center leading-relaxed text-balance", titleAr.length > 24 ? "text-base" : titleAr.length > 13 ? "text-lg" : "text-2xl")} lang="ar" translate="no" dir="rtl">
              {titleAr}
            </span>
          </span>
        </span>
        <span className="mt-2.5 px-2 text-center text-sm leading-snug font-medium group-hover/book:text-primary">{title}</span>
        {note && <span className="mt-0.5 px-2 text-center text-xs text-muted-foreground">{note}</span>}
      </Link>
    </li>
  );
}

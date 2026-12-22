import { KeyRound, LogOut, Search, Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { starPath } from "@/shared/ui/motif";
import { getMessages } from "@/shared/i18n";
import { requireSession } from "@/shared/auth/auth";
import { LanguageSwitch } from "@/shared/layout/language-switch";

const t = getMessages();

export function SiteHeader({ menu }: { menu?: React.ReactNode } = {}) {
  return (
    <header className="overflow-x-clip border-b bg-card">
      <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3">
        {menu}
        <Link href="/" className="group/star flex items-center gap-2.5 text-foreground no-underline">
          {/* A spring: rings on the water around a star. */}
          <svg viewBox="0 0 44 44" aria-hidden className="size-9 shrink-0 fill-none stroke-primary">
            <circle cx="22" cy="22" r="20.5" opacity="0.35" />
            <circle cx="22" cy="22" r="15.5" opacity="0.65" />
            <path d={starPath(22, 22, 9.5)} className="fill-primary transition-transform duration-500 origin-center group-hover/star:rotate-45" />
          </svg>
          <span className="flex flex-col">
            <span className="font-display text-xl leading-tight font-semibold">{t.appName}</span>
            <span className="hidden text-sm text-muted-foreground sm:block">{t.appTagline}</span>
          </span>
        </Link>
        {/* One search for the whole site: the assistant finds the word or the
            address in the Quran, the hadiths, the books, the topics and the glossary. */}
        <form action="/assistant" role="search" className="order-last flex w-full gap-2 sm:order-none sm:w-auto sm:flex-1 sm:max-w-sm">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              type="search"
              name="q"
              maxLength={300}
              placeholder={t.assistant.headerPlaceholder}
              aria-label={t.assistant.headerLabel}
              className="ps-8"
            />
          </div>
        </form>
        {/* With a menu (reader pages), the language and the account move into it on a phone. */}
        <div className={menu ? "hidden min-w-0 flex-wrap items-center justify-end gap-2 lg:flex" : "flex min-w-0 flex-wrap items-center justify-end gap-2"}>
          <AccountBar />
        </div>
      </div>
    </header>
  );
}

// The language switch and the account: in the header, or inside the menu on a phone.
export function AccountBar() {
  return (
    <>
      <LanguageSwitch />
      <Suspense fallback={<span className="text-sm text-muted-foreground">{t.home.loading}</span>}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const session = await requireSession();

  return (
    <form action={signOut} className="flex min-w-0 flex-wrap items-center gap-3 text-sm">
      <span className="min-w-0 max-w-[14rem] truncate text-muted-foreground sm:max-w-xs">
        {t.home.signedInAs} {session.login}
      </span>
      {session.uid && (
        <Link href="/account/password" className="inline-flex items-center gap-1">
          <KeyRound className="size-4" />
          {t.account.password}
        </Link>
      )}
      {session.role === "admin" && (
        <Link href="/admin" className="inline-flex items-center gap-1">
          <Settings className="size-4" />
          {t.admin.link}
        </Link>
      )}
      <Button type="submit" variant="outline" size="sm">
        <LogOut />
        {t.nav.signOut}
      </Button>
    </form>
  );
}

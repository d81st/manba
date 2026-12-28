import "@/shared/ui/amiri-quran.css";
import { SiteShell } from "@/shared/layout/site-shell";

export default function TranslationsLayout({ children }: LayoutProps<"/translations">) {
  return <SiteShell>{children}</SiteShell>;
}

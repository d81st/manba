import "@/shared/ui/amiri-quran.css";
import { SiteShell } from "@/shared/layout/site-shell";

export default function GlossaryLayout({ children }: LayoutProps<"/glossary">) {
  return (
    <SiteShell>{children}</SiteShell>
  );
}

import "@/shared/ui/amiri-quran.css";
import { SiteShell } from "@/shared/layout/site-shell";

export default function PhrasesLayout({ children }: LayoutProps<"/phrases">) {
  return (
    <SiteShell>{children}</SiteShell>
  );
}

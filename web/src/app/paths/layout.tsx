import "@/shared/ui/amiri-quran.css";
import { SiteShell } from "@/shared/layout/site-shell";

export default function PathsLayout({ children }: LayoutProps<"/paths">) {
  return (
    <SiteShell>{children}</SiteShell>
  );
}

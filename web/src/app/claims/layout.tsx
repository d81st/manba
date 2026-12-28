import "@/shared/ui/amiri-quran.css";
import { SiteShell } from "@/shared/layout/site-shell";

export default function ClaimsLayout({ children }: LayoutProps<"/claims">) {
  return (
    <SiteShell>{children}</SiteShell>
  );
}

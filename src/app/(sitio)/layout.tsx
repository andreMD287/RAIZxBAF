import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { PilotNotice } from "@/components/site/PilotNotice";
import { SiteProvider } from "@/components/site/SiteProvider";

/** Páginas públicas: lo que ve quien llega a conocer a la fundación o a donar. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteProvider>
      <ScrollProgress />
      <PilotNotice />
      <SiteHeader />
      {children}
      <SiteFooter />
    </SiteProvider>
  );
}

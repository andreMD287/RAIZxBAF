import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteProvider } from "@/components/site/SiteProvider";

/** Páginas públicas: lo que ve quien llega a conocer a la fundación o a donar. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteProvider>
      <SiteHeader />
      {children}
      <SiteFooter />
    </SiteProvider>
  );
}

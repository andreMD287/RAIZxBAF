import { Suspense } from "react";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { SettleEntrance } from "@/components/motion/SettleEntrance";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { PilotNotice } from "@/components/site/PilotNotice";
import { SiteProvider } from "@/components/site/SiteProvider";
import { foundation } from "@/content/foundation";

/**
 * Quién es la fundación, en el formato que leen los buscadores: así el sitio
 * aparece con el nombre, la dirección y el teléfono correctos.
 */
const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "NGO",
  name: foundation.legalName,
  alternateName: foundation.shortName,
  description: foundation.summary,
  taxID: foundation.nit,
  telephone: "+57 312 454 1281",
  sameAs: [foundation.website],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Vereda Altamar",
    addressLocality: "La Calera",
    addressRegion: "Cundinamarca",
    addressCountry: "CO",
  },
};

/** Páginas públicas: lo que ve quien llega a conocer a la fundación o a donar. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION).replace(/</g, "\\u003c") }}
      />
      <ScrollProgress />
      {/* Lee la ruta, que solo se conoce al abrir la página: va aparte para no
          frenar el resto, que se sirve ya armado. */}
      <Suspense fallback={null}>
        <SettleEntrance />
      </Suspense>
      <PilotNotice />
      <SiteHeader />
      {children}
      <SiteFooter />
    </SiteProvider>
  );
}

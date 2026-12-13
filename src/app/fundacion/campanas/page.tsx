import { CampaignsSection } from "@/components/panel/CampaignsSection";

// La sección solo se muestra con la sesión abierta, que se comprueba en cada visita.
export const instant = false;

/** Las campañas con contrapartida de la fundación. */
export default function CampaignsSectionPage() {
  return <CampaignsSection />;
}

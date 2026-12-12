import type { Metadata } from "next";
import { Suspense } from "react";
import { CampaignLive } from "@/components/CampaignLive";

export const metadata: Metadata = {
  title: "Campaña con contrapartida",
  description:
    "Un donante bloquea un aporte en Stellar y solo se entrega a la fundación cuando la comunidad cumple la meta.",
};

/** Una campaña por su identificador, por ejemplo /campana/RAIZ-002. El componente lo lee de la dirección. */
export default function CampaignByIdRoute() {
  return (
    <Suspense>
      <CampaignLive />
    </Suspense>
  );
}

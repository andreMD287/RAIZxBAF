import type { Metadata } from "next";
import { Suspense } from "react";
import { CampaignLive } from "@/components/CampaignLive";

export const metadata: Metadata = {
  title: "Campaña con contrapartida",
  description:
    "Un donante bloquea un aporte en Stellar y solo se entrega a la fundación cuando la comunidad cumple la meta.",
};

/** La campaña que la fundación tiene en curso. */
export default function CampaignRoute() {
  return (
    <Suspense>
      <CampaignLive />
    </Suspense>
  );
}

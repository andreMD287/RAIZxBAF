"use client";

import { CampaignsManager } from "./CampaignsManager";
import { usePanelView } from "./PanelContext";
import { SectionTitle } from "./SectionTitle";

/** Las campañas con contrapartida: crear una, seguirlas y pedir la entrega o la devolución. */
export function CampaignsSection() {
  const { view, refresh } = usePanelView();
  return (
    <>
      <SectionTitle title="Campañas con contrapartida">
        Sirven para un momento especial: alguien promete un aporte y solo se entrega si la
        comunidad cumple una meta antes de una fecha.
      </SectionTitle>
      <CampaignsManager campaigns={view.campaigns} canExecute={view.canExecute} onChanged={refresh} />
    </>
  );
}

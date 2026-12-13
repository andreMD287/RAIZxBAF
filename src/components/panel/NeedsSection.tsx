"use client";

import { NeedsManager } from "./NeedsManager";
import { usePanelView } from "./PanelContext";
import { SectionTitle } from "./SectionTitle";

/** Para qué pide donaciones la fundación todo el año. */
export function NeedsSection() {
  const { view, refresh } = usePanelView();
  return (
    <>
      <SectionTitle title="Necesidades">
        Cada necesidad aparece en el inicio del sitio con su botón para donar. El dinero llega
        igual a la cuenta de la fundación; la necesidad dice para qué lo dio la persona.
      </SectionTitle>
      <NeedsManager needs={view.needs} onChanged={refresh} />
    </>
  );
}

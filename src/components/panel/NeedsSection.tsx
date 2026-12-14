"use client";

import { NeedsManager } from "./NeedsManager";
import { usePanelView } from "./PanelContext";
import { SectionTitle } from "./SectionTitle";

/** Lo que la fundación paga todo el año. Es una lista interna: quien dona no la ve. */
export function NeedsSection() {
  const { view, refresh } = usePanelView();
  return (
    <>
      <SectionTitle title="Necesidades">
        Lo que la fundación paga todo el año: el arriendo, la comida, los materiales. Es una
        lista interna: quien dona no la ve, solo elige «Donde más se necesite» o una campaña.
      </SectionTitle>
      <NeedsManager needs={view.needs} onChanged={refresh} />
    </>
  );
}

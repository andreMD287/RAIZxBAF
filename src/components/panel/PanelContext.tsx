"use client";

import { createContext, useContext } from "react";
import type { PanelView } from "@/lib/panel/types";

/** Lo que comparten todas las secciones del panel: los datos ya leídos y cómo volver a leerlos. */
export interface PanelData {
  view: PanelView;
  refresh: () => void;
}

export const PanelContext = createContext<PanelData | null>(null);

export function usePanelView(): PanelData {
  const data = useContext(PanelContext);
  if (!data) throw new Error("usePanelView se usa dentro del panel de la fundación.");
  return data;
}

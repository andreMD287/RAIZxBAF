"use client";

import { createContext, useContext } from "react";
import type { PanelView } from "@/lib/panel/types";

/** Lo que comparten todas las secciones del panel: los datos ya leídos y cómo volver a leerlos. */
export interface PanelData {
  view: PanelView;
  /** Termina cuando los datos nuevos ya llegaron. */
  refresh: () => Promise<void>;
  /** Avisa que la sesión venció, para que el panel pida iniciarla de nuevo. */
  expire: () => void;
}

export const PanelContext = createContext<PanelData | null>(null);

export function usePanelView(): PanelData {
  const data = useContext(PanelContext);
  if (!data) throw new Error("usePanelView se usa dentro del panel de la fundación.");
  return data;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { PanelView } from "@/lib/panel/types";

/** Cada cuánto se vuelve a leer el panel para que una donación nueva aparezca sola. */
const REFRESH_MS = 15000;

export type PanelState =
  | { kind: "loading" }
  | { kind: "ready"; view: PanelView }
  | { kind: "signed_out" }
  | { kind: "error"; message: string };

async function fetchPanel(): Promise<PanelState> {
  try {
    const response = await fetch("/api/fundacion/panel", { cache: "no-store" });
    if (response.status === 401) return { kind: "signed_out" };
    const body = await response.json();
    if (!response.ok) {
      return { kind: "error", message: body.error ?? "No se pudo leer el panel" };
    }
    return { kind: "ready", view: body as PanelView };
  } catch {
    return { kind: "error", message: "No se pudo leer el panel" };
  }
}

export function usePanel() {
  const [state, setState] = useState<PanelState>({ kind: "loading" });

  const refresh = useCallback(async () => {
    const next = await fetchPanel();
    // Un fallo momentáneo no debe borrar lo que ya se muestra.
    setState((current) => (next.kind === "error" && current.kind === "ready" ? current : next));
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  return { state, refresh };
}

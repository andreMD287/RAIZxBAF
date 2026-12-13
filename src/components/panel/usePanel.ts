"use client";

import { useCallback, useEffect, useState } from "react";
import type { PanelView } from "@/lib/panel/types";

/** Cada cuánto se vuelve a leer el panel para que una donación nueva aparezca sola. */
const REFRESH_MS = 15000;

const LOAD_FAILED = "No pudimos cargar el panel.";

export type PanelState =
  | { kind: "loading" }
  | { kind: "ready"; view: PanelView }
  | { kind: "signed_out" }
  | { kind: "error"; message: string };

async function fetchPanel(): Promise<PanelState> {
  try {
    const response = await fetch("/api/fundacion/panel", { cache: "no-store" });
    if (response.status === 401) return { kind: "signed_out" };
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      return { kind: "error", message: body?.error ?? `${LOAD_FAILED} Vuelve a intentar en un momento.` };
    }
    return { kind: "ready", view: body as PanelView };
  } catch {
    return { kind: "error", message: `${LOAD_FAILED} Revisa tu conexión y vuelve a intentar.` };
  }
}

export function usePanel() {
  const [state, setState] = useState<PanelState>({ kind: "loading" });

  const refresh = useCallback(async () => {
    const next = await fetchPanel();
    // Un fallo momentáneo no debe borrar lo que ya se muestra.
    setState((current) => (next.kind === "error" && current.kind === "ready" ? current : next));
  }, []);

  /** Una acción del panel recibió que la sesión venció: se avisa sin esperar la próxima lectura. */
  const expire = useCallback(() => setState({ kind: "signed_out" }), []);

  // Con la sesión vencida no tiene sentido seguir preguntando.
  const signedOut = state.kind === "signed_out";
  useEffect(() => {
    if (signedOut) return;
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh, signedOut]);

  return { state, refresh, expire };
}

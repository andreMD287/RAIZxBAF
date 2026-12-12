"use client";

import { useCallback, useEffect, useState } from "react";
import type { IncomeView } from "@/lib/income/types";

/** Cada cuánto se vuelven a leer los ingresos para que una donación nueva aparezca sola. */
const REFRESH_MS = 15000;

export type IncomeState =
  | { kind: "loading" }
  | { kind: "ready"; income: IncomeView }
  | { kind: "error"; message: string };

async function fetchIncome(): Promise<IncomeState> {
  try {
    const response = await fetch("/api/ingresos", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) {
      return { kind: "error", message: body.error ?? "No se pudieron leer los ingresos" };
    }
    return { kind: "ready", income: body as IncomeView };
  } catch {
    return { kind: "error", message: "No se pudieron leer los ingresos" };
  }
}

/**
 * Ingresos de la fundación leídos de la red.
 * `reloadKey` cambia cuando algo acaba de pasar (una donación) y hay que releer ya.
 */
export function useIncome(reloadKey: number = 0) {
  const [state, setState] = useState<IncomeState>({ kind: "loading" });

  const refresh = useCallback(async () => {
    const next = await fetchIncome();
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
  }, [refresh, reloadKey]);

  return { state, refresh };
}

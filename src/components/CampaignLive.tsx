"use client";

import { useEffect, useState } from "react";
import type { Campaign } from "@/lib/campaign/types";
import { CampaignPage } from "./CampaignPage";

/** Cada cuánto se vuelve a leer la campaña para que el avance se vea en vivo. */
const REFRESH_MS = 8000;

type State =
  | { kind: "loading" }
  | { kind: "ready"; campaign: Campaign }
  | { kind: "error"; message: string };

export function CampaignLive() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        const response = await fetch("/api/campaign", { cache: "no-store" });
        const body = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setState({ kind: "error", message: body.error ?? "No se pudo leer la campaña" });
        } else {
          setState({ kind: "ready", campaign: body as Campaign });
        }
      } catch {
        // Un fallo de red momentáneo no debe borrar lo que ya se muestra.
        if (!cancelled) {
          setState((current) =>
            current.kind === "ready"
              ? current
              : { kind: "error", message: "No se pudo leer la campaña" },
          );
        }
      }
    }

    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (state.kind === "loading") {
    return <p className="p-10 text-center text-zinc-500">Leyendo la campaña en la red…</p>;
  }
  if (state.kind === "error") {
    return <p className="p-10 text-center text-red-700">{state.message}</p>;
  }
  return <CampaignPage campaign={state.campaign} />;
}

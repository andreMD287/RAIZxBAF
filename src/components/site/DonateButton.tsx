"use client";

import { BUTTON_ACCENT } from "../ui";
import { useSite } from "./SiteProvider";

/** Botón "Donar" para cualquier página pública. Desaparece si la campaña ya cerró. */
export function DonateButton({ className = "" }: { className?: string }) {
  const { donate, donateBusy, state } = useSite();
  if (state.kind === "ready" && state.campaign.status !== "open") return null;

  return (
    <button
      type="button"
      onClick={donate}
      disabled={donateBusy || state.kind !== "ready"}
      className={`${BUTTON_ACCENT} ${className}`}
    >
      {donateBusy ? "Abriendo tu billetera…" : "Donar"}
    </button>
  );
}

"use client";

import { BUTTON_ACCENT } from "../ui";
import { useSite } from "./SiteProvider";

/**
 * Botón "Donar" para cualquier página pública. Con `destination` abre el
 * diálogo con ese destino ya marcado; sin él, con "donde más se necesite".
 */
export function DonateButton({
  className = "",
  destination,
  label = "Donar",
}: {
  className?: string;
  destination?: string;
  label?: string;
}) {
  const { donate, donateBusy } = useSite();

  return (
    <button
      type="button"
      onClick={() => donate(destination)}
      disabled={donateBusy}
      className={`${BUTTON_ACCENT} ${className}`}
    >
      {donateBusy ? "Abriendo tu billetera…" : label}
    </button>
  );
}

"use client";

import { BUTTON_ACCENT } from "../ui";
import { useSite } from "./SiteProvider";

/**
 * Botón "Donar" para cualquier página pública. Con `destination` abre el
 * diálogo con ese destino ya marcado; sin él, con "donde más se necesite".
 * Con `amount` el diálogo abre con ese monto escrito.
 */
export function DonateButton({
  className = "",
  destination,
  amount,
  label = "Donar",
}: {
  className?: string;
  destination?: string;
  /** Monto en USDC con el que abre el diálogo. */
  amount?: number;
  label?: string;
}) {
  const { donate, donateBusy } = useSite();

  return (
    <button
      type="button"
      onClick={() => donate(destination, amount)}
      disabled={donateBusy}
      className={`${BUTTON_ACCENT} ${className}`}
    >
      {donateBusy ? "Abriendo tu billetera…" : label}
    </button>
  );
}

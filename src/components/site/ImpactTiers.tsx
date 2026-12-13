"use client";

import { foundation } from "@/content/foundation";
import { formatCop, usdcToCover } from "@/lib/rates/cop";
import { useCopRate } from "../useCopRate";
import { DonateButton } from "./DonateButton";

const TIER_COLORS = ["bg-palette-2", "bg-palette-5", "bg-palette-1"];

/**
 * En qué se convierte una donación, con los montos en pesos que usa la
 * fundación. Cuando se conoce la tasa de hoy, cada tarjeta dice a cuántos USDC
 * equivale, que es la moneda en la que se dona aquí.
 */
export function ImpactTiers() {
  const copRate = useCopRate();

  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {foundation.impact.map((tier, index) => {
        const usdc = copRate === null ? null : usdcToCover(tier.pesos, copRate);
        return (
        <li
          key={tier.pesos}
          className={`flex flex-col items-start gap-4 rounded-3xl border-2 border-ink p-6 shadow-hard sm:p-8 ${TIER_COLORS[index % TIER_COLORS.length]}`}
        >
          <p className="font-display text-5xl leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums sm:text-6xl">
            {formatCop(tier.pesos)}
          </p>
          <p className="text-lg font-semibold">{tier.detail}</p>
          <p className="mt-auto min-h-6 text-sm">
            {usdc !== null && (
              <>
                Son cerca de <span className="font-semibold tabular-nums">{usdc} USDC</span>, con la
                TRM de hoy.
              </>
            )}
          </p>
          <DonateButton amount={usdc ?? undefined} label={usdc === null ? "Donar" : `Donar ${usdc} USDC`} />
        </li>
        );
      })}
    </ul>
  );
}

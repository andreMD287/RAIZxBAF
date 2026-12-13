import type { CSSProperties, ReactNode } from "react";
import type { Campaign } from "@/lib/campaign/types";
import { money } from "@/lib/campaign/format";
import {
  matchStateOf,
  progressOf,
  segmentsOf,
  totalIfGoalMet,
  type MatchState,
} from "@/lib/campaign/meter";
import { ESCROW_FEE_LABEL } from "@/lib/trustless/fee";
import { CountUp } from "./motion/CountUp";
import { CheckIcon, ClockIcon, LockIcon, LockOpenIcon, ReturnIcon } from "./icons";

/**
 * Medidor de la campaña: una sola barra con todo lo que recibiría la fundación.
 * La parte izquierda es lo que dona la comunidad y se llena donación por donación;
 * la derecha es el aporte de contrapartida, rayado mientras está en custodia.
 * Los anchos son proporcionales a los montos.
 */

const MATCH_BADGE: Record<MatchState, { label: string; icon: ReactNode }> = {
  pending: { label: "Por bloquear", icon: <LockOpenIcon /> },
  locked: { label: "Bloqueado", icon: <LockIcon /> },
  releasing: { label: "Por entregar", icon: <LockOpenIcon /> },
  released: { label: "Entregado", icon: <CheckIcon /> },
  expired: { label: "Plazo vencido", icon: <ClockIcon /> },
  refunded: { label: "Devuelto", icon: <ReturnIcon /> },
};

const MATCH_ZONE: Record<MatchState, string> = {
  pending: "border-2 border-dashed border-on-ink-muted/60",
  locked: "match-hatch bg-on-ink/10",
  releasing: "match-hatch match-releasing bg-on-ink/10",
  released: "bg-accent",
  expired: "match-hatch bg-on-ink/10 opacity-60",
  refunded: "border-2 border-dashed border-on-ink-muted/60",
};

/** Cada donación toma un color de la paleta; el rosa queda para el aporte. */
const SEGMENT_COLORS = ["bg-palette-5", "bg-palette-2", "bg-palette-3", "bg-palette-4"];

export function MatchMeter({ campaign }: { campaign: Campaign }) {
  const { goalAmount, matchAmount, raisedAmount, asset } = campaign;
  const state = matchStateOf(campaign);
  const badge = MATCH_BADGE[state];
  const segments = segmentsOf(campaign);
  // Si la comunidad supera la meta, la barra queda llena en vez de desbordarse.
  const scale = Math.max(goalAmount, raisedAmount);
  const progress = progressOf(campaign);
  const total = (
    <strong className="font-semibold text-on-ink">
      {money(totalIfGoalMet(campaign))} {asset}
    </strong>
  );
  const fee = `La custodia del aporte cobra una comisión de ${ESCROW_FEE_LABEL}.`;
  /** Qué pasa con el aporte, dicho en el tiempo que corresponde a cada momento. */
  const outcome: Record<MatchState, ReactNode> = {
    pending: (
      <>
        Falta que el donante de la contrapartida ponga su aporte. Cuando lo haga y la comunidad
        llegue a {money(goalAmount)} {asset}, la fundación recibe {total} en total.
      </>
    ),
    locked: (
      <>
        Cuando la comunidad llegue a {money(goalAmount)} {asset}, la fundación recibe {total} en
        total. {fee}
      </>
    ),
    releasing: (
      <>
        La comunidad cumplió la meta. El aporte de {money(matchAmount)} {asset} sale de la custodia
        hacia la cuenta de la fundación, que recibe {total} en total.
      </>
    ),
    released: (
      <>
        La comunidad cumplió la meta y el aporte ya se entregó: con él, la fundación recibió{" "}
        {total} por la meta de esta campaña. {fee}
      </>
    ),
    expired: (
      <>
        El plazo venció sin cumplir la meta. Lo que donó la comunidad ya está en la cuenta de la
        fundación; el aporte de contrapartida se devuelve a quien lo puso.
      </>
    ),
    refunded: (
      <>
        El plazo venció sin cumplir la meta. Lo que donó la comunidad ya está en la cuenta de la
        fundación; el aporte de contrapartida se devolvió a quien lo puso.
      </>
    ),
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1.5 sm:gap-2">
        <div className="flex min-w-0 flex-col gap-3" style={{ flex: `${goalAmount} 1 0%` }}>
          <p className="flex flex-col">
            <span className="text-sm text-on-ink-muted sm:text-base">La comunidad lleva</span>
            <span className="font-display text-6xl leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums sm:text-8xl">
              <CountUp value={raisedAmount} />
            </span>
            <span className="mt-1 text-sm text-on-ink-muted sm:text-base">
              de {money(goalAmount)} {asset}
            </span>
          </p>
          <div
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Avance de la meta de la comunidad"
            className="flex h-14 overflow-hidden rounded-l-2xl rounded-r-md border-2 border-on-ink/30 bg-on-ink/12 sm:h-16"
          >
            {segments.map((segment, index) => (
              <span
                key={segment.key}
                className={`meter-segment h-full border-r-2 border-ink ${SEGMENT_COLORS[index % SEGMENT_COLORS.length]}`}
                style={
                  { width: `${(segment.amount / scale) * 100}%`, "--i": index } as CSSProperties
                }
              />
            ))}
          </div>
        </div>

        <div
          className="flex min-w-32 flex-col justify-end gap-3"
          style={{ flex: `${matchAmount} 1 0%` }}
        >
          <p className="flex flex-col">
            <span className="text-sm text-on-ink-muted sm:text-base">Contrapartida</span>
            <span className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] tabular-nums sm:text-5xl">
              {money(matchAmount)}
            </span>
            <span className="mt-1 text-sm text-on-ink-muted sm:text-base">{asset}</span>
          </p>
          <div
            className={`flex h-14 items-center justify-center rounded-l-md rounded-r-2xl sm:h-16 ${MATCH_ZONE[state]}`}
          >
            <span className="inline-flex -rotate-2 items-center gap-1.5 rounded-full border-2 border-on-ink bg-ink px-3 py-1.5 text-sm font-bold text-on-ink">
              {badge.icon}
              {badge.label}
            </span>
          </div>
        </div>
      </div>

      <p className="max-w-[60ch] text-on-ink-muted">{outcome[state]}</p>
    </div>
  );
}

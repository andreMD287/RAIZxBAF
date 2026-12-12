import type { CSSProperties, ReactNode } from "react";
import type { Campaign } from "@/lib/campaign/types";
import { money } from "@/lib/campaign/format";
import { CheckIcon, ClockIcon, LockIcon, LockOpenIcon, ReturnIcon } from "./icons";

/**
 * Medidor de la campaña: una sola barra con todo lo que recibiría la fundación.
 * La parte izquierda es lo que dona la comunidad y se llena donación por donación;
 * la derecha es el aporte de contrapartida, rayado mientras está retenido.
 * Los anchos son proporcionales a los montos.
 */

/** En qué está el aporte de contrapartida. */
export type MatchState = "pending" | "locked" | "releasing" | "released" | "expired" | "refunded";

export function matchStateOf(campaign: Campaign): MatchState {
  switch (campaign.status) {
    case "open":
      return campaign.escrowUrl ? "locked" : "pending";
    case "goal_met":
      return "releasing";
    case "released":
      return "released";
    case "expired":
      return "expired";
    case "refunded":
      return "refunded";
  }
}

const MATCH_BADGE: Record<MatchState, { label: string; icon: ReactNode }> = {
  pending: { label: "Por bloquear", icon: <LockOpenIcon /> },
  locked: { label: "Bloqueado", icon: <LockIcon /> },
  releasing: { label: "Liberando", icon: <LockOpenIcon /> },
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

/** Más tramos que estos ya no se distinguen: se dibuja un solo relleno. */
const MAX_SEGMENTS = 30;

interface Segment {
  key: string;
  amount: number;
}

/** Un tramo por donación, en el orden en que llegaron. */
function segmentsOf(campaign: Campaign): Segment[] {
  const { donations, raisedAmount } = campaign;
  const listed = donations.reduce((sum, donation) => sum + donation.amount, 0);
  const complete = Math.abs(listed - raisedAmount) < 0.005;
  if (donations.length === 0 || donations.length > MAX_SEGMENTS || !complete) {
    return raisedAmount > 0 ? [{ key: "total", amount: raisedAmount }] : [];
  }
  return [...donations]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .map((donation) => ({ key: donation.txUrl, amount: donation.amount }));
}

export function MatchMeter({ campaign }: { campaign: Campaign }) {
  const { goalAmount, matchAmount, raisedAmount, asset } = campaign;
  const state = matchStateOf(campaign);
  const badge = MATCH_BADGE[state];
  const segments = segmentsOf(campaign);
  // Si la comunidad supera la meta, la barra queda llena en vez de desbordarse.
  const scale = Math.max(goalAmount, raisedAmount);
  const progress = Math.min(100, (raisedAmount / goalAmount) * 100);
  const matchGoesToFoundation = state !== "expired" && state !== "refunded";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1.5 sm:gap-2">
        <div className="flex min-w-0 flex-col gap-3" style={{ flex: `${goalAmount} 1 0%` }}>
          <p className="flex flex-col">
            <span className="text-sm text-on-ink-muted sm:text-base">La comunidad lleva</span>
            <span className="font-display text-5xl leading-none font-semibold tabular-nums sm:text-7xl">
              {money(raisedAmount)}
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
            className="flex h-14 overflow-hidden rounded-l-2xl rounded-r-md bg-on-ink/12 sm:h-16"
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
            <span className="font-display text-3xl leading-none font-semibold tabular-nums sm:text-5xl">
              {money(matchAmount)}
            </span>
            <span className="mt-1 text-sm text-on-ink-muted sm:text-base">{asset}</span>
          </p>
          <div
            className={`flex h-14 items-center justify-center rounded-l-md rounded-r-2xl sm:h-16 ${MATCH_ZONE[state]}`}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-on-ink">
              {badge.icon}
              {badge.label}
            </span>
          </div>
        </div>
      </div>

      <p className="max-w-[60ch] text-on-ink-muted">
        {matchGoesToFoundation ? (
          <>
            Cuando la comunidad llegue a {money(goalAmount)} {asset}, la fundación recibe{" "}
            <strong className="font-semibold text-on-ink">
              {money(goalAmount + matchAmount)} {asset}
            </strong>{" "}
            en total.
          </>
        ) : (
          <>
            La meta no se cumplió antes del plazo. Lo que donó la comunidad ya está en la cuenta de
            la fundación; el aporte de contrapartida vuelve a quien lo comprometió.
          </>
        )}
      </p>
    </div>
  );
}

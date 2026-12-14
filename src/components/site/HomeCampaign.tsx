"use client";

import Link from "next/link";
import { dateTime } from "@/lib/campaign/format";
import { MatchMeter } from "../MatchMeter";
import { Sticker } from "../motion/Sticker";
import { BUTTON_INK, FOCUS } from "../ui";
import { DonateButton } from "./DonateButton";
import { useSite } from "./SiteProvider";

const LINK_ON_INK = `inline-flex min-h-11 items-center rounded-sm font-semibold text-on-ink underline decoration-palette-1 decoration-2 underline-offset-4 transition-colors duration-150 hover:text-palette-2 ${FOCUS} focus-visible:outline-palette-2`;

/** La campaña abierta en el inicio: cuánto va y qué falta para que se entregue el aporte. */
export function HomeCampaign() {
  const { state, refresh } = useSite();

  if (state.kind === "loading") {
    return (
      <div role="status" className="h-96 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted">
        <span className="sr-only">Leyendo la campaña en la red…</span>
      </div>
    );
  }
  // Sin campaña con contrapartida, el inicio se queda con la donación sin destino.
  if (state.kind === "empty") return null;
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl border-2 border-ink bg-card p-6 shadow-hard">
        <p role="alert" className="font-display text-xl font-bold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </div>
    );
  }

  const { campaign } = state;
  return (
    <div className="on-dark relative flex flex-col gap-6 rounded-[2.5rem] border-2 border-ink bg-ink p-5 text-on-ink shadow-[8px_8px_0_var(--color-palette-1)] sm:gap-8 sm:p-10">
      <Sticker
        stamp={false}
        color="bg-palette-2"
        tilt={4}
        className="absolute -top-5 right-5 text-base sm:right-10 sm:text-lg"
      >
        Con contrapartida
      </Sticker>
      <div className="flex flex-col gap-2 pt-3">
        <h2
          id="campana-titulo"
          className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.03em] sm:text-6xl"
        >
          {campaign.title}
        </h2>
        {/* Para qué es la campaña: va a pleno contraste porque es lo que decide si alguien dona. */}
        <p className="max-w-[60ch] text-lg sm:text-xl">{campaign.program}</p>
      </div>

      <MatchMeter campaign={campaign} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t-2 border-on-ink/15 pt-5 sm:pt-6">
        {campaign.status === "open" && (
          <DonateButton
            destination={campaign.id}
            label="Donar a la campaña"
            className="focus-visible:outline-on-ink"
          />
        )}
        <p className="text-on-ink-muted">
          Plazo: <span className="text-on-ink">{dateTime(campaign.deadline)}</span>, hora de
          Colombia
        </p>
        <Link href={`/campana/${campaign.id}`} className={`${LINK_ON_INK} sm:ml-auto`}>
          Ver la campaña completa
        </Link>
      </div>
    </div>
  );
}

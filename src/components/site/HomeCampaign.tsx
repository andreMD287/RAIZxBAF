"use client";

import Link from "next/link";
import { dateTime } from "@/lib/campaign/format";
import { MatchMeter } from "../MatchMeter";
import { BUTTON_INK, FOCUS } from "../ui";
import { DonateButton } from "./DonateButton";
import { useSite } from "./SiteProvider";

const LINK_ON_INK = `inline-flex min-h-11 items-center rounded-sm font-medium text-on-ink underline underline-offset-4 transition-colors duration-150 hover:text-accent ${FOCUS} focus-visible:outline-accent`;

/** La campaña activa en el inicio: cuánto va y qué falta para liberar el aporte. */
export function HomeCampaign() {
  const { state, refresh } = useSite();

  if (state.kind === "loading") {
    return (
      <div role="status" className="h-96 animate-pulse rounded-3xl bg-muted">
        <span className="sr-only">Leyendo la campaña en la red…</span>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6">
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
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
    <div className="flex flex-col gap-6 rounded-3xl bg-ink p-5 text-on-ink sm:gap-8 sm:p-10">
      <div className="flex flex-col gap-2">
        <h2 id="campana-titulo" className="font-display text-3xl leading-tight font-semibold sm:text-5xl">
          {campaign.title}
        </h2>
        <p className="max-w-[60ch] text-on-ink-muted sm:text-lg">{campaign.program}</p>
      </div>

      <MatchMeter campaign={campaign} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-on-ink/15 pt-5 sm:pt-6">
        <DonateButton className="focus-visible:outline-on-ink" />
        <p className="text-on-ink-muted">
          Plazo: <span className="text-on-ink">{dateTime(campaign.deadline)}</span>
        </p>
        <Link href="/campana" className={`${LINK_ON_INK} sm:ml-auto`}>
          Ver la campaña completa
        </Link>
      </div>
    </div>
  );
}

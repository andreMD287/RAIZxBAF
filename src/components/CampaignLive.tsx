"use client";

import { CampaignPage } from "./CampaignPage";
import { useSite } from "./site/SiteProvider";
import { BUTTON_INK, PAGE } from "./ui";

/** La campaña tal como está en la red en este momento, con sus estados de carga y error. */
export function CampaignLive() {
  const { state, refresh, donate, donateBusy } = useSite();

  if (state.kind === "loading") {
    return (
      <main className={`${PAGE} flex flex-col gap-10 py-8 sm:py-12`}>
        <p role="status" className="font-display text-xl font-semibold">
          Leyendo la campaña en la red…
        </p>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-3xl bg-muted" />
      </main>
    );
  }
  if (state.kind === "error") {
    return (
      <main className={`${PAGE} flex flex-col items-start gap-4 py-8 sm:py-12`}>
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </main>
    );
  }

  return <CampaignPage campaign={state.campaign} onDonate={() => donate(state.campaign.id)} donateBusy={donateBusy} />;
}

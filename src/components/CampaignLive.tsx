"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CampaignPage } from "./CampaignPage";
import { OtherCampaigns } from "./OtherCampaigns";
import { useSite } from "./site/SiteProvider";
import { BUTTON_INK, BUTTON_OUTLINE_LG, PAGE } from "./ui";

/**
 * Una campaña tal como está en la red en este momento. En /campana muestra la
 * destacada; en /campana/RAIZ-002 muestra esa. Debajo, las demás campañas.
 */
export function CampaignLive() {
  const params = useParams<{ id?: string }>();
  const { state, campaigns, refresh, donate, donateBusy } = useSite();
  const wanted = params.id?.toUpperCase();

  if (campaigns === null && state.kind !== "error") {
    return (
      <main className={`${PAGE} flex flex-col gap-10 py-10 sm:py-14`}>
        <p role="status" className="font-display text-xl font-bold">
          Leyendo la campaña en la red…
        </p>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted" />
      </main>
    );
  }
  if (state.kind === "error") {
    return (
      <main className={`${PAGE} flex flex-col items-start gap-4 py-10 sm:py-14`}>
        <p role="alert" className="font-display text-xl font-bold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </main>
    );
  }

  const campaign = wanted
    ? campaigns?.find((item) => item.id === wanted)
    : state.kind === "ready"
      ? state.campaign
      : undefined;

  if (!campaign) {
    return (
      <main className={`${PAGE} flex flex-col items-start gap-6 py-12 sm:py-20`}>
        <h1 className="max-w-[18ch] font-display text-5xl leading-[0.92] font-extrabold tracking-[-0.035em] text-balance sm:text-7xl">
          {wanted ? "No encontramos esa campaña" : "Ahora no hay una campaña con meta"}
        </h1>
        <p className="max-w-[52ch] text-lg sm:text-xl">
          {wanted
            ? "Puede que el enlace esté mal escrito. Estas son las campañas de la fundación."
            : "La fundación sigue recibiendo donaciones todo el año para sus gastos de cada mes."}
        </p>
        <Link href="/" className={BUTTON_OUTLINE_LG}>
          Ver en qué puedes ayudar
        </Link>
        <OtherCampaigns />
      </main>
    );
  }

  return (
    <>
      <CampaignPage
        campaign={campaign}
        onDonate={() => donate(campaign.id)}
        donateBusy={donateBusy}
      />
      <div className={`${PAGE} pb-16 sm:pb-24`}>
        <OtherCampaigns except={campaign.id} />
      </div>
    </>
  );
}

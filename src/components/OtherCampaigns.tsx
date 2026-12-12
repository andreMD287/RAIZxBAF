"use client";

import Link from "next/link";
import { money } from "@/lib/campaign/format";
import type { Campaign, CampaignStatus } from "@/lib/campaign/types";
import { useSite } from "./site/SiteProvider";
import { FOCUS } from "./ui";

const RESULT: Record<CampaignStatus, { text: string; color: string }> = {
  open: { text: "Abierta", color: "bg-palette-3" },
  goal_met: { text: "Meta cumplida", color: "bg-palette-2" },
  released: { text: "Aporte entregado", color: "bg-palette-2" },
  expired: { text: "Plazo vencido", color: "bg-card" },
  refunded: { text: "Aporte devuelto", color: "bg-card" },
};

function CampaignRow({ campaign }: { campaign: Campaign }) {
  const result = RESULT[campaign.status];
  return (
    <li>
      <Link
        href={`/campana/${campaign.id}`}
        className={`pop-sm flex flex-wrap items-center gap-x-6 gap-y-2 rounded-3xl border-2 border-ink bg-card px-5 py-4 hover:bg-palette-4/50 ${FOCUS}`}
      >
        <span className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em]">
          {campaign.title}
        </span>
        <span className={`-rotate-2 rounded-lg border-2 border-ink px-2 py-0.5 text-sm font-bold ${result.color}`}>
          {result.text}
        </span>
        <span className="font-semibold tabular-nums sm:ml-auto">
          {money(campaign.raisedAmount)} de {money(campaign.goalAmount)} {campaign.asset}
        </span>
      </Link>
    </li>
  );
}

/** Las demás campañas de la fundación que ya tienen su aporte bloqueado, abiertas o terminadas. */
export function OtherCampaigns({ except }: { except?: string }) {
  const { campaigns } = useSite();
  const others = (campaigns ?? []).filter(
    (campaign) => campaign.matchLocked && campaign.id !== except,
  );
  if (others.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-5" aria-labelledby="otras-campanas-titulo">
      <h2
        id="otras-campanas-titulo"
        className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl"
      >
        {except ? "Otras campañas" : "Campañas de la fundación"}
      </h2>
      <ul className="flex flex-col gap-3">
        {others.map((campaign) => (
          <CampaignRow key={campaign.id} campaign={campaign} />
        ))}
      </ul>
    </section>
  );
}

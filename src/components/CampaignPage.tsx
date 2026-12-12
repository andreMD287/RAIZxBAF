import type { Campaign, CampaignEventKind, CampaignStatus } from "@/lib/campaign/types";

/**
 * Pantalla de campaña provisional. Solo presenta datos: no llama a la red
 * ni conoce wallets, así que el diseño final puede reemplazarla sin tocar la lógica.
 */
export interface CampaignPageProps {
  campaign: Campaign;
  onDonate?: () => void;
}

const STATUS_TEXT: Record<CampaignStatus, string> = {
  open: "Campaña en curso: el aporte está bloqueado hasta que se cumpla la meta",
  goal_met: "Meta cumplida: liberando el aporte a la fundación",
  released: "Meta cumplida: la fundación recibió el aporte",
  expired: "El plazo venció sin cumplir la meta",
  refunded: "El plazo venció: el aporte volvió al donante",
};

const EVENT_TEXT: Record<CampaignEventKind, string> = {
  match_locked: "Se bloqueó el aporte de contrapartida",
  donation: "Donación de la comunidad",
  goal_verified: "Se verificó que la meta se cumplió",
  match_released: "El aporte se entregó a la fundación",
  match_refunded: "El aporte se devolvió al donante",
};

const money = (amount: number) =>
  amount.toLocaleString("es-CO", { maximumFractionDigits: 2 });

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export function CampaignPage({ campaign, onDonate }: CampaignPageProps) {
  const progress = Math.min(100, (campaign.raisedAmount / campaign.goalAmount) * 100);
  const canDonate = campaign.status === "open" && onDonate;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-zinc-500">{campaign.foundationName}</p>
        <h1 className="text-3xl font-semibold tracking-tight">{campaign.title}</h1>
        <p className="text-zinc-600">{campaign.program}</p>
      </header>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5">
        <p className="font-medium">
          {campaign.status === "open" && !campaign.escrowUrl
            ? "Campaña en preparación: falta bloquear el aporte de contrapartida"
            : STATUS_TEXT[campaign.status]}
        </p>
        <div
          className="h-3 overflow-hidden rounded-full bg-zinc-100"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Avance de la meta de la comunidad"
        >
          <div className="h-full bg-emerald-600" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-sm text-zinc-600">
          La comunidad lleva{" "}
          <strong className="text-zinc-900">
            {money(campaign.raisedAmount)} de {money(campaign.goalAmount)} {campaign.asset}
          </strong>
          . Plazo: {dateTime(campaign.deadline)}.
        </p>
        {canDonate && (
          <button
            type="button"
            onClick={onDonate}
            className="mt-1 self-start rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
          >
            Donar
          </button>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-5">
        <h2 className="font-medium">Aporte de contrapartida</h2>
        <p className="text-sm text-zinc-600">
          {campaign.matchDonorName} comprometió{" "}
          <strong className="text-zinc-900">
            {money(campaign.matchAmount)} {campaign.asset}
          </strong>{" "}
          que solo se entregan a la fundación si la comunidad cumple la meta.
        </p>
        {campaign.escrowUrl ? (
          <a className="text-sm text-emerald-700 underline" href={campaign.escrowUrl}>
            Verificar que el aporte está bloqueado
          </a>
        ) : (
          <p className="text-sm text-zinc-500">El aporte aún no se ha bloqueado.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Lo que ha pasado</h2>
        {campaign.events.length === 0 ? (
          <p className="text-sm text-zinc-500">Todavía no hay movimientos.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {campaign.events.map((event) => (
              <li
                key={`${event.kind}-${event.txUrl}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"
              >
                <span>{EVENT_TEXT[event.kind]}</span>
                <span className="text-zinc-500">
                  {dateTime(event.at)} ·{" "}
                  <a className="underline" href={event.txUrl}>
                    comprobante
                  </a>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Donaciones recientes</h2>
        {campaign.donations.length === 0 ? (
          <p className="text-sm text-zinc-500">Aún no hay donaciones.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {campaign.donations.map((donation) => (
              <li
                key={donation.txUrl}
                className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"
              >
                <span>
                  {donation.donor} donó {money(donation.amount)} {campaign.asset}
                </span>
                <span className="text-zinc-500">
                  {dateTime(donation.at)} ·{" "}
                  <a className="underline" href={donation.txUrl}>
                    comprobante
                  </a>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

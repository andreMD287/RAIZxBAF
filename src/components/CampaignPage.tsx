import type { Campaign, CampaignEventKind, CampaignStatus } from "@/lib/campaign/types";

/**
 * Pantalla de campaña provisional. Solo presenta datos: no llama a la red
 * ni conoce billeteras, así que el diseño final puede reemplazarla sin tocar la lógica.
 */
export interface CampaignPageProps {
  campaign: Campaign;
  onDonate?: () => void;
  /** Verdadero mientras se abre el selector de billeteras. */
  donateBusy?: boolean;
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

const LINK =
  "rounded-sm font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";
const CARD = "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6";

const money = (amount: number) =>
  amount.toLocaleString("es-CO", { maximumFractionDigits: 2 });

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export function CampaignPage({ campaign, onDonate, donateBusy = false }: CampaignPageProps) {
  const progress = Math.min(100, (campaign.raisedAmount / campaign.goalAmount) * 100);
  const canDonate = campaign.status === "open" && onDonate;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:gap-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">{campaign.foundationName}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {campaign.title}
        </h1>
        <p className="text-lg text-muted-foreground">{campaign.program}</p>
      </header>

      <section className={CARD} aria-labelledby="meta-titulo">
        <h2 id="meta-titulo" className="text-lg font-semibold">
          {campaign.status === "open" && !campaign.escrowUrl
            ? "Campaña en preparación: falta bloquear el aporte de contrapartida"
            : STATUS_TEXT[campaign.status]}
        </h2>
        <div
          className="h-3 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Avance de la meta de la comunidad"
        >
          <div
            className="h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
        <p className="text-muted-foreground">
          La comunidad lleva{" "}
          <strong className="text-foreground">
            {money(campaign.raisedAmount)} de {money(campaign.goalAmount)} {campaign.asset}
          </strong>
          . Plazo: {dateTime(campaign.deadline)}.
        </p>
        {canDonate && (
          <button
            type="button"
            onClick={onDonate}
            disabled={donateBusy}
            className="mt-1 min-h-11 cursor-pointer self-start rounded-lg bg-accent px-6 text-lg font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-progress disabled:opacity-80"
          >
            {donateBusy ? "Abriendo tu billetera…" : "Donar"}
          </button>
        )}
      </section>

      <section className={CARD} aria-labelledby="aporte-titulo">
        <h2 id="aporte-titulo" className="text-lg font-semibold">
          Aporte de contrapartida
        </h2>
        <p className="text-muted-foreground">
          {campaign.matchDonorName} comprometió{" "}
          <strong className="text-foreground">
            {money(campaign.matchAmount)} {campaign.asset}
          </strong>{" "}
          que solo se entregan a la fundación si la comunidad cumple la meta.
        </p>
        {campaign.escrowUrl ? (
          <a className={`${LINK} self-start`} href={campaign.escrowUrl} target="_blank" rel="noreferrer">
            Verificar que el aporte está bloqueado
          </a>
        ) : (
          <p className="text-muted-foreground">El aporte aún no se ha bloqueado.</p>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="historia-titulo">
        <h2 id="historia-titulo" className="text-lg font-semibold">
          Lo que ha pasado
        </h2>
        {campaign.events.length === 0 ? (
          <p className="text-muted-foreground">Todavía no hay movimientos.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-border">
            {campaign.events.map((event) => (
              <li
                key={`${event.kind}-${event.txUrl}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
              >
                <span>{EVENT_TEXT[event.kind]}</span>
                <span className="text-sm text-muted-foreground">
                  {dateTime(event.at)} ·{" "}
                  <a className={LINK} href={event.txUrl} target="_blank" rel="noreferrer">
                    comprobante
                  </a>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="donaciones-titulo">
        <h2 id="donaciones-titulo" className="text-lg font-semibold">
          Donaciones recientes
        </h2>
        {campaign.donations.length === 0 ? (
          <p className="text-muted-foreground">Aún no hay donaciones. La primera puede ser la tuya.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {campaign.donations.map((donation) => (
              <li
                key={donation.txUrl}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
              >
                <span>
                  <span className="font-mono text-sm">{donation.donor}</span> donó{" "}
                  <strong>
                    {money(donation.amount)} {campaign.asset}
                  </strong>
                </span>
                <span className="text-sm text-muted-foreground">
                  {dateTime(donation.at)} ·{" "}
                  <a className={LINK} href={donation.txUrl} target="_blank" rel="noreferrer">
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

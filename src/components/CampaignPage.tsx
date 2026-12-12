import type { Campaign, CampaignStatus } from "@/lib/campaign/types";
import { dateTime, money } from "@/lib/campaign/format";
import { ExternalIcon } from "./icons";
import { MatchMeter } from "./MatchMeter";
import { MatchSteps } from "./MatchSteps";

/**
 * Pantalla de campaña. Solo presenta datos: no llama a la red ni conoce
 * billeteras, así que el diseño puede cambiar sin tocar la lógica.
 */
export interface CampaignPageProps {
  campaign: Campaign;
  onDonate?: () => void;
  /** Verdadero mientras se abre el selector de billeteras. */
  donateBusy?: boolean;
}

const STATUS_TEXT: Record<CampaignStatus, string> = {
  open: "El aporte está bloqueado hasta que la comunidad cumpla la meta",
  goal_met: "Meta cumplida: el aporte se está entregando a la fundación",
  released: "Meta cumplida: la fundación recibió el aporte",
  expired: "El plazo venció sin cumplir la meta",
  refunded: "El plazo venció y el aporte volvió al donante",
};

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2";
const LINK = `inline-flex items-center gap-1 rounded-sm font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground ${FOCUS} focus-visible:outline-ring`;
const LINK_ON_INK = `inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-on-ink underline underline-offset-4 transition-colors duration-150 hover:text-accent ${FOCUS} focus-visible:outline-accent`;

export function CampaignPage({ campaign, onDonate, donateBusy = false }: CampaignPageProps) {
  const canDonate = campaign.status === "open" && onDonate;
  const preparing = campaign.status === "open" && !campaign.escrowUrl;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-8 sm:gap-14 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-lg font-semibold">{campaign.foundationName}</p>
          <p className="rounded-full bg-palette-2 px-3 py-1 text-sm font-medium">
            Red de pruebas de Stellar: no es dinero real
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="max-w-[18ch] font-display text-5xl leading-[0.95] font-semibold tracking-tight text-balance sm:text-7xl">
            {campaign.title}
          </h1>
          <p className="max-w-[60ch] text-lg text-muted-foreground sm:text-xl">{campaign.program}</p>
        </div>
      </header>

      <section
        aria-labelledby="meta-titulo"
        className="flex flex-col gap-6 rounded-3xl bg-ink p-5 text-on-ink sm:gap-8 sm:p-10"
      >
        <h2 id="meta-titulo" className="font-display text-xl leading-snug font-semibold sm:text-2xl">
          {preparing
            ? "Campaña en preparación: falta bloquear el aporte de contrapartida"
            : STATUS_TEXT[campaign.status]}
        </h2>

        <MatchMeter campaign={campaign} />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-on-ink/15 pt-5 sm:pt-6">
          {canDonate && (
            <button
              type="button"
              onClick={onDonate}
              disabled={donateBusy}
              className={`min-h-12 cursor-pointer rounded-full bg-accent px-8 font-display text-lg font-semibold text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-strong active:scale-[0.97] ${FOCUS} focus-visible:outline-on-ink disabled:cursor-progress disabled:opacity-80`}
            >
              {donateBusy ? "Abriendo tu billetera…" : "Donar"}
            </button>
          )}
          <p className="text-on-ink-muted">
            Plazo: <span className="text-on-ink">{dateTime(campaign.deadline)}</span>
          </p>
          {campaign.escrowUrl && (
            <a
              className={`${LINK_ON_INK} sm:ml-auto`}
              href={campaign.escrowUrl}
              target="_blank"
              rel="noreferrer"
            >
              Verificar el aporte bloqueado
              <ExternalIcon />
            </a>
          )}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <section className="flex flex-col gap-5" aria-labelledby="pasos-titulo">
          <h2 id="pasos-titulo" className="font-display text-2xl font-semibold sm:text-3xl">
            Cómo se libera el aporte
          </h2>
          <MatchSteps campaign={campaign} />
        </section>

        <section className="flex flex-col gap-5" aria-labelledby="donaciones-titulo">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="donaciones-titulo" className="font-display text-2xl font-semibold sm:text-3xl">
              Donaciones
            </h2>
            {campaign.donations.length > 0 && (
              <p className="text-muted-foreground">
                {campaign.donations.length === 1
                  ? "1 donación"
                  : `${campaign.donations.length} donaciones`}
              </p>
            )}
          </div>

          {campaign.donations.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-muted-foreground">
              Aún no hay donaciones. La primera puede ser la tuya.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
              {campaign.donations.map((donation) => (
                <li
                  key={donation.txUrl}
                  className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-mono text-sm">{donation.donor}</span>
                    <span className="text-sm text-muted-foreground">{dateTime(donation.at)}</span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <span className="font-display text-xl leading-tight font-semibold tabular-nums">
                      {money(donation.amount)} {campaign.asset}
                    </span>
                    <a
                      className={`${LINK} text-sm`}
                      href={donation.txUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Ver comprobante
                      <ExternalIcon />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
        <p className="max-w-[70ch]">
          Los montos de esta página se leen directamente de la red de Stellar. Cada comprobante
          abre la transacción en un explorador público, donde cualquiera puede revisarla.
        </p>
      </footer>
    </main>
  );
}

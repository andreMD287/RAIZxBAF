import type { Campaign, CampaignStatus } from "@/lib/campaign/types";
import { dateTime, money } from "@/lib/campaign/format";
import { ExternalIcon } from "./icons";
import { MatchMeter } from "./MatchMeter";
import { MatchSteps } from "./MatchSteps";
import { RiseText } from "./motion/RiseText";
import { Sticker } from "./motion/Sticker";
import { BUTTON_ACCENT, FOCUS, H1, LINK, PAGE } from "./ui";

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
  open: "El aporte está en custodia hasta que la comunidad cumpla la meta",
  goal_met: "Meta cumplida: el aporte se está entregando a la fundación",
  released: "Meta cumplida: la fundación recibió el aporte",
  expired: "El plazo venció sin cumplir la meta",
  refunded: "El plazo venció y el aporte se devolvió a quien lo puso",
};

/** Lo que dice la calcomanía de la esquina según cómo va la campaña. */
const STATUS_STICKER: Record<CampaignStatus, { text: string; color: string }> = {
  open: { text: "Campaña abierta", color: "bg-palette-3" },
  goal_met: { text: "Meta cumplida", color: "bg-palette-2" },
  released: { text: "Aporte entregado", color: "bg-palette-2" },
  expired: { text: "Plazo vencido", color: "bg-card" },
  refunded: { text: "Aporte devuelto", color: "bg-card" },
};

const LINK_ON_INK = `inline-flex min-h-11 items-center gap-1 rounded-sm font-semibold text-on-ink underline decoration-palette-1 decoration-2 underline-offset-4 transition-colors duration-150 hover:text-palette-2 ${FOCUS} focus-visible:outline-palette-2`;
const H2 = "font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl";

export function CampaignPage({ campaign, onDonate, donateBusy = false }: CampaignPageProps) {
  // Mientras el aporte no esté bloqueado la campaña no recibe donaciones para su meta.
  const preparing = campaign.status === "open" && !campaign.matchLocked;
  const canDonate = campaign.status === "open" && campaign.matchLocked && onDonate;
  const sticker = STATUS_STICKER[campaign.status];

  return (
    <main className={`${PAGE} flex flex-col gap-12 overflow-x-clip py-10 sm:gap-16 sm:py-14`}>
      <header className="rise-now flex flex-col items-start gap-5">
        <Sticker color={preparing ? "bg-card" : sticker.color} tilt={-3} className="text-base sm:text-lg">
          {preparing ? "En preparación" : sticker.text}
        </Sticker>
        <h1 className={`${H1} max-w-[14ch] text-[clamp(3rem,10vw,7.5rem)]`}>
          <RiseText text={campaign.title} />
        </h1>
        {/* Lo primero que necesita saber quien llega: en qué se va a usar lo que done. */}
        <div
          className="rise-block flex max-w-[60ch] flex-col gap-1.5"
          style={{ "--delay": "350ms" } as React.CSSProperties}
        >
          <h2 className="font-display text-lg font-bold sm:text-xl">Para qué es</h2>
          <p className="text-lg sm:text-xl">{campaign.program}</p>
        </div>
      </header>

      <section
        aria-labelledby="meta-titulo"
        className="on-dark flex flex-col gap-6 rounded-[2.5rem] border-2 border-ink bg-ink p-5 text-on-ink shadow-[8px_8px_0_var(--color-palette-1)] sm:gap-8 sm:p-10"
      >
        <h2 id="meta-titulo" className="font-display text-xl leading-snug font-bold sm:text-2xl">
          {preparing
            ? "Campaña en preparación: falta que su donante ponga el aporte"
            : STATUS_TEXT[campaign.status]}
        </h2>

        <MatchMeter campaign={campaign} />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t-2 border-on-ink/15 pt-5 sm:pt-6">
          {canDonate && (
            <button
              type="button"
              onClick={onDonate}
              disabled={donateBusy}
              className={`${BUTTON_ACCENT} focus-visible:outline-on-ink`}
            >
              {donateBusy ? "Abriendo tu billetera…" : "Donar"}
            </button>
          )}
          <p className="text-on-ink-muted">
            Plazo: <span className="text-on-ink">{dateTime(campaign.deadline)}</span>, hora de
            Colombia
          </p>
          {campaign.escrowUrl && (
            <a
              className={`${LINK_ON_INK} sm:ml-auto`}
              href={campaign.escrowUrl}
              target="_blank"
              rel="noreferrer"
            >
              {campaign.matchLocked ? "Comprobar el aporte en custodia" : "Ver la custodia"}
              <span className="sr-only"> (abre un explorador público en otra pestaña)</span>
              <ExternalIcon />
            </a>
          )}
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <section className="flex flex-col gap-6" aria-labelledby="pasos-titulo">
          <h2 id="pasos-titulo" className={H2}>
            Cómo funciona la contrapartida
          </h2>
          <MatchSteps campaign={campaign} />
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="donaciones-titulo">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="donaciones-titulo" className={H2}>
              Donaciones
            </h2>
            {campaign.donations.length > 0 && (
              <p className="font-semibold">
                {campaign.donations.length === 1
                  ? "1 donación"
                  : `${campaign.donations.length} donaciones`}
              </p>
            )}
          </div>

          {campaign.donations.length === 0 ? (
            <p className="rounded-3xl border-2 border-dashed border-ink p-6 text-lg">
              Aún no hay donaciones. La primera puede ser la tuya.
            </p>
          ) : (
            <ul className="flex flex-col divide-y-2 divide-ink overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-hard">
              {campaign.donations.map((donation) => (
                <li
                  key={donation.txUrl}
                  className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors duration-150 hover:bg-palette-4/50 sm:px-5"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-mono text-sm">{donation.donor}</span>
                    <span className="text-sm text-muted-foreground">{dateTime(donation.at)}</span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <span className="font-display text-xl leading-tight font-extrabold tabular-nums">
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
    </main>
  );
}

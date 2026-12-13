"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { dateTime, money, shortAddress } from "@/lib/campaign/format";
import type { Campaign } from "@/lib/campaign/types";
import { ESCROW_FEE_LABEL, netOfEscrowFee } from "@/lib/trustless/fee";
import { signWithWallet } from "@/lib/wallet/kit";
import { ExternalIcon } from "./icons";
import { Sticker } from "./motion/Sticker";
import { PageIntro } from "./site/PageIntro";
import { useSite } from "./site/SiteProvider";
import { BUTTON_ACCENT, BUTTON_OUTLINE, BUTTON_OUTLINE_LG, LINK, PAGE } from "./ui";

/**
 * Aquí quien pone el aporte de contrapartida lo deja bloqueado en el contrato
 * de la campaña, firmando con su propia billetera. La fundación no toca ese
 * dinero: solo sale por la regla de la campaña.
 */

type Step = "idle" | "preparing" | "signing" | "sending";

const STEP_TEXT: Record<Exclude<Step, "idle">, string> = {
  preparing: "Preparando el bloqueo…",
  signing: "Confirma en tu billetera…",
  sending: "Registrando tu aporte, tarda cerca de medio minuto…",
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error ?? "No pudimos bloquear el aporte. Intenta de nuevo.");
  }
  return data as T;
}

function Terms({ campaign }: { campaign: Campaign }) {
  const { asset, matchAmount, goalAmount, deadline } = campaign;
  const rows = [
    { term: "Tu aporte", detail: `${money(matchAmount)} ${asset}, que quedan en custodia: nadie los puede mover por fuera de esta regla.` },
    { term: "La meta", detail: `Que antes del ${dateTime(deadline)} la comunidad done ${money(goalAmount)} ${asset} a la fundación.` },
    {
      term: "Si se cumple",
      detail: `Tu aporte se entrega solo a la fundación: recibe ${money(netOfEscrowFee(matchAmount))} ${asset}, porque la custodia cobra ${ESCROW_FEE_LABEL} de comisión.`,
    },
    { term: "Si no se cumple", detail: "Al vencer el plazo, tu aporte se devuelve completo a la billetera con la que lo pusiste." },
  ];
  return (
    <dl className="flex flex-col divide-y-2 divide-ink overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-hard">
      {rows.map((row) => (
        <div key={row.term} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:gap-6">
          <dt className="shrink-0 font-display text-lg font-bold sm:w-40">{row.term}</dt>
          <dd className="max-w-[56ch]">{row.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LockMatch() {
  const params = useParams<{ id: string }>();
  const id = params.id.toUpperCase();
  const { campaigns, wallet, refresh } = useSite();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  /** Comprobante del bloqueo recién hecho, antes de que la lista se vuelva a leer. */
  const [justLocked, setJustLocked] = useState<string | null>(null);
  const busy = step !== "idle";

  if (campaigns === null) {
    return (
      <main className={`${PAGE} flex flex-col gap-10 py-10 sm:py-14`}>
        <p role="status" className="font-display text-xl font-bold">
          Leyendo la campaña en la red…
        </p>
        <div aria-hidden="true" className="h-80 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted" />
      </main>
    );
  }

  const campaign = campaigns.find((item) => item.id === id);
  if (!campaign) {
    return (
      <main className={`${PAGE} flex flex-col items-start gap-6 py-12 sm:py-20`}>
        <h1 className="max-w-[18ch] font-display text-5xl leading-[0.92] font-extrabold tracking-[-0.035em] text-balance sm:text-7xl">
          No encontramos esa campaña
        </h1>
        <p className="max-w-[52ch] text-lg sm:text-xl">
          Revisa el enlace que te envió la fundación: puede que le falte una parte.
        </p>
        <Link href="/" className={BUTTON_OUTLINE_LG}>
          Ir al inicio
        </Link>
      </main>
    );
  }

  const lockReceipt =
    justLocked ?? campaign.events.find((event) => event.kind === "match_locked")?.txUrl;
  const locked = campaign.matchLocked || justLocked !== null;
  // El servidor ya compara el plazo con la hora actual al calcular el estado.
  const expired = !locked && campaign.status === "expired";

  async function lock() {
    setError(null);
    try {
      const address = wallet.address ?? (await wallet.connect());
      if (!address) return;

      setStep("preparing");
      const prepared = await postJson<{ xdr: string; ticket: string }>("/api/aporte/preparar", {
        id,
        donor: address,
      });

      setStep("signing");
      let signedXdr: string;
      try {
        signedXdr = await signWithWallet(prepared.xdr, address);
      } catch {
        throw new Error(
          "No se confirmó en tu billetera. Si no lo cancelaste tú, revisa que esté desbloqueada y en la misma cuenta, y vuelve a intentar.",
        );
      }

      setStep("sending");
      const sent = await postJson<{ txUrl: string }>("/api/aporte/enviar", {
        id,
        signedXdr,
        ticket: prepared.ticket,
      });
      setJustLocked(sent.txUrl);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos bloquear el aporte.");
    } finally {
      setStep("idle");
    }
  }

  return (
    <main className={`${PAGE} flex flex-col gap-10 overflow-x-clip py-10 sm:gap-14 sm:py-14`}>
      <PageIntro
        title={locked ? "El aporte ya está bloqueado" : `Bloquea tu aporte para ${campaign.title}`}
        sticker={
          <Sticker color={locked ? "bg-palette-3" : "bg-palette-1"} tilt={-3} className="text-base sm:text-lg">
            {locked ? "Aporte bloqueado" : "Aporte de contrapartida"}
          </Sticker>
        }
      >
        {locked
          ? `Los ${money(campaign.matchAmount)} ${campaign.asset} están en custodia. Desde ya la comunidad puede donar para cumplir la meta.`
          : `${campaign.foundationName} te invita a poner la contrapartida de esta campaña: ${campaign.program}`}
      </PageIntro>

      <Terms campaign={campaign} />

      {locked ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={`/campana/${campaign.id}`} className={BUTTON_OUTLINE_LG}>
            Ver la campaña
          </Link>
          {lockReceipt && (
            <a className={LINK} href={lockReceipt} target="_blank" rel="noreferrer">
              Ver el comprobante del bloqueo
              <ExternalIcon />
            </a>
          )}
        </div>
      ) : expired ? (
        <p className="max-w-[60ch] rounded-3xl border-2 border-dashed border-ink p-6 text-lg">
          El plazo de esta campaña ya venció, así que el aporte no se puede bloquear. Si todavía
          quieres apoyar a la fundación, pídele que cree una campaña nueva.
        </p>
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-[2.5rem] border-2 border-ink bg-palette-4 p-6 shadow-hard-lg sm:p-10">
          <p className="max-w-[56ch] text-lg">
            Necesitas una billetera de Stellar con {money(campaign.matchAmount)} {campaign.asset}.
            Al confirmar, ese monto sale de tu billetera y queda en custodia; nadie, tampoco la
            fundación, lo puede mover por fuera de la regla de arriba.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={lock} disabled={busy || wallet.connecting} className={BUTTON_ACCENT}>
              <span aria-live="polite">
                {busy
                  ? STEP_TEXT[step]
                  : wallet.address
                    ? `Bloquear ${money(campaign.matchAmount)} ${campaign.asset}`
                    : "Conectar mi billetera"}
              </span>
            </button>
            {wallet.address && !busy && (
              <button type="button" onClick={wallet.disconnect} className={BUTTON_OUTLINE}>
                Usar otra billetera
              </button>
            )}
          </div>
          {wallet.address && (
            <p>
              Billetera conectada: <span className="font-mono">{shortAddress(wallet.address)}</span>
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-xl border-2 border-destructive bg-card px-4 py-2.5 font-semibold text-destructive">
              {error}{" "}
              {error.includes("Cómo donar") && (
                <Link href="/como-donar" className={LINK}>
                  Abrir «Cómo donar»
                </Link>
              )}
            </p>
          )}
          <p className="text-sm">
            Versión piloto: el aporte se bloquea con USDC de prueba, no con dinero real.
          </p>
        </div>
      )}
    </main>
  );
}

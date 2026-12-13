"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { dateTime, money } from "@/lib/campaign/format";
import type { PanelCampaign, VerifyResult } from "@/lib/panel/types";
import { ESCROW_FEE_LABEL, netOfEscrowFee } from "@/lib/trustless/fee";
import { ExternalIcon } from "../icons";
import { BUTTON_ACCENT, BUTTON_OUTLINE, BUTTON_OUTLINE_LG, LINK } from "../ui";
import { usePanelView } from "./PanelContext";
import { panelRequest, UNAVAILABLE } from "./request";

/** Entregar o devolver el aporte: lo que dice cada paso, de la pregunta al resultado. */
interface MatchAction {
  /** El botón que abre la confirmación. */
  label: string;
  /** Qué va a pasar, dicho antes de hacerlo. */
  summary: string;
  confirmLabel: string;
  busyLabel: string;
  busyNote: string;
  /** Qué decir si no se pudo. */
  failed: string;
}

/** Sobre la tarjeta oscura el foco se marca en claro para que se vea. */
const FOCUS_ON_DARK = "focus-visible:outline-on-ink";

/**
 * Qué pasa con el aporte de contrapartida y qué puede hacer la fundación ahora.
 * Entregar o devolver no se puede deshacer, así que primero se confirma. Aun
 * así el dinero solo se mueve si la regla de la campaña se cumple.
 */
export function MatchControl({
  item,
  canExecute,
  onChanged,
}: {
  item: PanelCampaign;
  /** Falso si al servidor le faltan llaves para mover el aporte. */
  canExecute: boolean;
  onChanged: () => void | Promise<void>;
}) {
  const { expire } = usePanelView();
  const { campaign, nextAction } = item;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const question = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // El foco sigue a la persona: a la pregunta cuando aparece y de vuelta al botón si se arrepiente.
  useEffect(() => {
    if (confirming) question.current?.focus();
    else if (wasConfirming.current) trigger.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  async function verify(failed: string) {
    setBusy(true);
    setError(null);
    const reply = await panelRequest("/api/fundacion/verificar", "POST", { id: campaign.id }, failed);
    if (reply.expired) {
      setBusy(false);
      expire();
      return;
    }
    if (!reply.ok) {
      // Si falló a medio camino el aporte pudo moverse: se lee de nuevo cómo quedó la campaña.
      await onChanged();
      setBusy(false);
      setError(reply.error);
      return;
    }
    const result = reply.data as VerifyResult;
    // Se espera a tener la campaña al día para no ofrecer otra vez lo que ya se hizo.
    await onChanged();
    setBusy(false);
    setConfirming(false);
    if (result.executed && result.action === "release") {
      sileo.success({
        title: "Aporte entregado",
        description: "El aporte de contrapartida ya está en la cuenta de la fundación.",
      });
    } else if (result.executed && result.action === "refund") {
      sileo.info({
        title: "Aporte devuelto",
        description: "El aporte de contrapartida volvió a quien lo comprometió.",
      });
    } else {
      sileo.info({
        title: "El aporte no se movió",
        description: "La campaña ya no estaba en ese punto. Revisa cómo quedó.",
      });
    }
  }

  const missing = Math.max(0, campaign.goalAmount - campaign.raisedAmount);
  const match = `${money(campaign.matchAmount)} ${campaign.asset}`;
  const net = `${money(netOfEscrowFee(campaign.matchAmount))} ${campaign.asset}`;
  const eventUrl = (kind: "match_released" | "match_refunded" | "match_locked") =>
    campaign.events.find((event) => event.kind === kind)?.txUrl;

  let message: string;
  let action: MatchAction | null = null;
  let receipt: string | undefined;

  if (campaign.status === "released") {
    message = `La meta se cumplió y la fundación recibió ${net} del aporte de contrapartida.`;
    receipt = eventUrl("match_released");
  } else if (campaign.status === "refunded") {
    message = "El plazo venció sin cumplir la meta y el aporte volvió a quien lo comprometió.";
    receipt = eventUrl("match_refunded");
  } else if (nextAction === "release") {
    message =
      "La comunidad cumplió la meta. El aporte se entrega solo a la cuenta de la fundación en unos minutos; si no llega, puedes pedir la entrega aquí.";
    action = {
      label: "Entregar el aporte a la fundación",
      summary: `Se entregan ${net} a la cuenta de la fundación: el aporte de ${match} menos la comisión del ${ESCROW_FEE_LABEL}. No se puede deshacer.`,
      confirmLabel: "Sí, entregar el aporte",
      busyLabel: "Entregando el aporte…",
      busyNote: "Estamos entregando el aporte. Tarda cerca de medio minuto; no cierres esta página.",
      failed: "No se pudo entregar el aporte.",
    };
  } else if (nextAction === "refund") {
    message =
      "El plazo venció sin cumplir la meta. El aporte se devuelve solo a quien lo comprometió en unos minutos; si no pasa, puedes pedir la devolución aquí. Lo que donó la comunidad ya es de la fundación.";
    action = {
      label: "Devolver el aporte al donante",
      summary: `Se devuelve el aporte de ${match} a quien lo comprometió. No se puede deshacer.`,
      confirmLabel: "Sí, devolver el aporte",
      busyLabel: "Devolviendo el aporte…",
      busyNote: "Estamos devolviendo el aporte. Tarda cerca de medio minuto; no cierres esta página.",
      failed: "No se pudo devolver el aporte.",
    };
  } else if (!campaign.matchLocked) {
    message =
      campaign.status === "expired"
        ? "El plazo venció sin que el aporte quedara en custodia. Esta campaña no recibió donaciones para su meta."
        : `Falta que ${campaign.matchDonorName} deje en custodia su aporte de ${match}. Envíale el enlace con el botón «Copiar enlace para el donante del aporte»: hasta entonces la campaña no aparece en el sitio ni recibe donaciones.`;
  } else {
    message = `El aporte de ${match} está en custodia. Faltan ${money(missing)} ${campaign.asset} de la comunidad para que se entregue, con plazo hasta el ${dateTime(campaign.deadline)}`;
    receipt = eventUrl("match_locked");
  }

  // Con otro nombre y sin reasignar, para usarlo dentro de los botones.
  const pending = action;

  return (
    <div className="flex flex-col items-start gap-4 border-t-2 border-on-ink/15 pt-5 sm:pt-6">
      <p className="max-w-[62ch] text-lg text-on-ink">{message}</p>
      {pending && !confirming && (
        <div className="flex flex-col items-start gap-2">
          <button
            ref={trigger}
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
            disabled={!canExecute}
            className={`${BUTTON_ACCENT} ${FOCUS_ON_DARK}`}
          >
            {pending.label}
          </button>
          {!canExecute && <p className="max-w-[62ch] text-on-ink-muted">{UNAVAILABLE}</p>}
        </div>
      )}
      {pending && confirming && (
        <div
          ref={question}
          tabIndex={-1}
          role="group"
          aria-label={pending.label}
          className={`flex flex-col items-start gap-4 rounded-2xl border-2 border-on-ink/40 p-4 focus-visible:outline-3 focus-visible:outline-offset-3 sm:p-5 ${FOCUS_ON_DARK}`}
        >
          <p className="max-w-[58ch] text-lg font-semibold text-on-ink">{pending.summary}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => verify(pending.failed)}
              disabled={busy}
              className={`${BUTTON_ACCENT} ${FOCUS_ON_DARK}`}
            >
              {busy ? pending.busyLabel : pending.confirmLabel}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className={`${BUTTON_OUTLINE_LG} ${FOCUS_ON_DARK}`}
            >
              Volver
            </button>
          </div>
          {busy && (
            <p role="status" className="text-on-ink-muted">
              {pending.busyNote}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-on-ink px-4 py-2.5 font-medium text-destructive">
          {error}
        </p>
      )}
      {receipt && (
        <a
          className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-on-ink underline underline-offset-4 transition-colors duration-150 hover:text-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
          href={receipt}
          target="_blank"
          rel="noreferrer"
        >
          Ver el comprobante en el explorador público
          <ExternalIcon />
        </a>
      )}
    </div>
  );
}

/**
 * Copia un enlace de la campaña para compartirlo: el de su página pública o,
 * mientras el aporte no esté en custodia, el que se le envía a quien lo va a poner.
 */
export function ShareCampaign({ id, matchLocked }: { id: string; matchLocked: boolean }) {
  const [copied, setCopied] = useState(false);
  const path = matchLocked ? `/campana/${id}` : `/aporte/${id}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      sileo.error({ title: "No se pudo copiar el enlace" });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button type="button" onClick={copy} className={BUTTON_OUTLINE}>
        {copied
          ? "Enlace copiado"
          : matchLocked
            ? "Copiar enlace para compartir"
            : "Copiar enlace para el donante del aporte"}
      </button>
      <Link className={`${LINK} min-h-11`} href={path}>
        {matchLocked ? "Abrir la página de la campaña" : "Abrir la página del aporte"}
      </Link>
    </div>
  );
}

"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { dateTime, money } from "@/lib/campaign/format";
import Link from "next/link";
import type { PanelCampaign, VerifyResult } from "@/lib/panel/types";
import { netOfEscrowFee } from "@/lib/trustless/fee";
import { ExternalIcon } from "../icons";
import { BUTTON_ACCENT, BUTTON_OUTLINE, LINK } from "../ui";

/**
 * Qué pasa con el aporte de contrapartida y qué puede hacer la fundación ahora.
 * El botón solo pide la verificación: el dinero se mueve si la regla se cumple.
 */
export function MatchControl({
  item,
  canExecute,
  onChanged,
}: {
  item: PanelCampaign;
  /** Falso si al servidor le faltan llaves para mover el aporte. */
  canExecute: boolean;
  onChanged: () => void;
}) {
  const { campaign, nextAction } = item;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/fundacion/verificar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: campaign.id }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? "No se pudo verificar la meta.");
      const result = body as VerifyResult;
      if (result.executed && result.action === "release") {
        sileo.success({
          title: "Aporte entregado",
          description: "El contrato envió el aporte de contrapartida a la cuenta de la fundación.",
        });
      } else if (result.executed && result.action === "refund") {
        sileo.info({
          title: "Aporte devuelto",
          description: "El aporte de contrapartida volvió a quien lo comprometió.",
        });
      }
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo verificar la meta.");
    } finally {
      setBusy(false);
    }
  }

  const missing = Math.max(0, campaign.goalAmount - campaign.raisedAmount);
  const eventUrl = (kind: "match_released" | "match_refunded" | "match_locked") =>
    campaign.events.find((event) => event.kind === kind)?.txUrl;

  let message: string;
  let action: { label: string; busyLabel: string } | null = null;
  let receipt: string | undefined;

  if (campaign.status === "released") {
    message = `La meta se cumplió y la fundación recibió ${money(netOfEscrowFee(campaign.matchAmount))} ${campaign.asset} del aporte de contrapartida.`;
    receipt = eventUrl("match_released");
  } else if (campaign.status === "refunded") {
    message = "El plazo venció sin cumplir la meta y el aporte volvió a quien lo comprometió.";
    receipt = eventUrl("match_refunded");
  } else if (nextAction === "release") {
    message = `La comunidad cumplió la meta. Pide la entrega y el contrato envía ${money(netOfEscrowFee(campaign.matchAmount))} ${campaign.asset} a la cuenta de la fundación.`;
    action = { label: "Entregar el aporte a la fundación", busyLabel: "Entregando el aporte…" };
  } else if (nextAction === "refund") {
    message =
      "El plazo venció sin cumplir la meta. El aporte debe volver a quien lo comprometió; lo que donó la comunidad ya es de la fundación.";
    action = { label: "Devolver el aporte al donante", busyLabel: "Devolviendo el aporte…" };
  } else if (!campaign.matchLocked) {
    message =
      campaign.status === "expired"
        ? "El plazo venció sin que nadie bloqueara el aporte. Esta campaña no recibió donaciones para su meta."
        : `Falta que ${campaign.matchDonorName} bloquee los ${money(campaign.matchAmount)} ${campaign.asset}. Envíale el enlace de abajo: hasta entonces la campaña no aparece en el sitio ni recibe donaciones.`;
  } else {
    message = `El aporte de ${money(campaign.matchAmount)} ${campaign.asset} está bloqueado. Faltan ${money(missing)} ${campaign.asset} de la comunidad para que se entregue, con plazo hasta el ${dateTime(campaign.deadline)}`;
    receipt = eventUrl("match_locked");
  }

  return (
    <div className="flex flex-col items-start gap-4 border-t-2 border-on-ink/15 pt-5 sm:pt-6">
      <p className="max-w-[62ch] text-lg text-on-ink">{message}</p>
      {action && (
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={verify}
            disabled={busy || !canExecute}
            className={`${BUTTON_ACCENT} focus-visible:outline-on-ink`}
          >
            {busy ? action.busyLabel : action.label}
          </button>
          {busy && (
            <p role="status" className="text-on-ink-muted">
              Se está registrando en la red de Stellar. Tarda cerca de medio minuto.
            </p>
          )}
          {!canExecute && (
            <p className="text-on-ink-muted">
              Al servidor le faltan las llaves del verificador para mover el aporte.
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
          Ver el comprobante en la red
          <ExternalIcon />
        </a>
      )}
    </div>
  );
}

/**
 * Copia un enlace de la campaña para compartirlo: el de su página pública o,
 * mientras el aporte no esté bloqueado, el que se le envía a quien lo va a poner.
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
      <Link className={LINK} href={path}>
        {matchLocked ? "Abrir la página de la campaña" : "Abrir la página del aporte"}
      </Link>
    </div>
  );
}

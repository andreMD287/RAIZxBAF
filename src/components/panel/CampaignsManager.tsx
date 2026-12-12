"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { CAMPAIGN_TEXT_LIMITS } from "@/lib/campaign/edit";
import type { CampaignStatus } from "@/lib/campaign/types";
import type { PanelCampaign } from "@/lib/panel/types";
import { MatchMeter } from "../MatchMeter";
import { BUTTON_INK, BUTTON_OUTLINE, FOCUS } from "../ui";
import { CampaignTextsForm } from "./CampaignTextsForm";
import { MatchControl, ShareCampaign } from "./MatchControl";

/**
 * Las campañas con contrapartida de la fundación: crear una nueva, seguir las
 * que están en curso y pedir la entrega o la devolución del aporte.
 */

type Field = "title" | "program" | "matchDonorName" | "goalAmount" | "matchAmount" | "deadline";
type Draft = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const EMPTY: Draft = {
  title: "",
  program: "",
  matchDonorName: "",
  goalAmount: "",
  matchAmount: "",
  deadline: "",
};

const INPUT = `w-full rounded-xl border-2 bg-card px-3.5 py-2.5 text-base ${FOCUS}`;

const STATUS: Record<CampaignStatus, { text: string; color: string }> = {
  open: { text: "En curso", color: "bg-palette-3" },
  goal_met: { text: "Meta cumplida", color: "bg-palette-2" },
  released: { text: "Aporte entregado", color: "bg-palette-2" },
  expired: { text: "Plazo vencido", color: "bg-card" },
  refunded: { text: "Aporte devuelto", color: "bg-card" },
};

function NewCampaignForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const response = await fetch("/api/fundacion/campanas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors(body.fields ?? {});
        setFormError(body.error ?? "No se pudo crear la campaña.");
        return;
      }
      sileo.success({
        title: "Campaña creada",
        description: "Envíale el enlace a quien pone el aporte para que lo bloquee.",
        duration: 8000,
      });
      onDone();
    } catch {
      setFormError("No se pudo crear la campaña. Revisa tu conexión y vuelve a intentar.");
    } finally {
      setSaving(false);
    }
  }

  const field = (name: Field) => ({
    id: `campana-nueva-${name}`,
    name,
    value: draft[name],
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": `campana-nueva-${name}-ayuda`,
    className: `${INPUT} ${errors[name] ? "border-destructive" : "border-ink"}`,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((current) => ({ ...current, [name]: event.target.value })),
  });
  const help = (name: Field, text: string, max?: number) => (
    <p
      id={`campana-nueva-${name}-ayuda`}
      className={`text-sm ${errors[name] ? "font-semibold text-destructive" : "text-muted-foreground"}`}
    >
      {errors[name] ?? text}
      {max && (
        <span className="tabular-nums text-muted-foreground">
          {" "}
          {draft[name].length}/{max}
        </span>
      )}
    </p>
  );
  const label = (name: Field, text: string) => (
    <label htmlFor={`campana-nueva-${name}`} className="font-semibold">
      {text}
    </label>
  );

  return (
    <form
      onSubmit={create}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">
          Nueva campaña con contrapartida
        </h3>
        <p className="max-w-[64ch] text-muted-foreground">
          Alguien se compromete a donar un monto si la comunidad junta otro antes de una fecha. Su
          aporte queda bloqueado en un contrato hasta que se cumpla la meta.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        {label("title", "Nombre de la campaña")}
        <input type="text" maxLength={CAMPAIGN_TEXT_LIMITS.title} {...field("title")} />
        {help("title", "Es el titular de la página de la campaña.", CAMPAIGN_TEXT_LIMITS.title)}
      </div>

      <div className="flex flex-col gap-1.5">
        {label("program", "Para qué es")}
        <textarea rows={3} maxLength={CAMPAIGN_TEXT_LIMITS.program} {...field("program")} />
        {help("program", "Una o dos frases sobre lo que se logra con estas donaciones.", CAMPAIGN_TEXT_LIMITS.program)}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {label("goalAmount", "Meta de la comunidad, en USDC")}
          <input type="text" inputMode="decimal" {...field("goalAmount")} />
          {help("goalAmount", "Lo que deben sumar las donaciones de la gente.")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("matchAmount", "Aporte de contrapartida, en USDC")}
          <input type="text" inputMode="decimal" {...field("matchAmount")} />
          {help("matchAmount", "Lo que pone el donante si la meta se cumple.")}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {label("deadline", "Plazo, en hora de Colombia")}
          <input type="datetime-local" {...field("deadline")} />
          {help("deadline", "Hasta cuándo puede cumplirse la meta.")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("matchDonorName", "Quién pone el aporte")}
          <input type="text" maxLength={CAMPAIGN_TEXT_LIMITS.matchDonorName} {...field("matchDonorName")} />
          {help("matchDonorName", "Como quiere aparecer. Puede ser «Un donante anónimo».", CAMPAIGN_TEXT_LIMITS.matchDonorName)}
        </div>
      </div>

      <p className="max-w-[64ch] text-sm text-muted-foreground">
        Al crearla se abre un contrato en Stellar para el aporte. La meta, el aporte y el plazo no
        se pueden cambiar después: son la regla con la que la gente decide donar.
      </p>
      {formError && (
        <p role="alert" className="font-semibold text-destructive">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={BUTTON_INK}>
          {saving ? "Creando el contrato…" : "Crear campaña"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={BUTTON_OUTLINE}>
          Cancelar
        </button>
        {saving && (
          <p role="status" className="text-muted-foreground">
            Se está abriendo el contrato en Stellar. Tarda cerca de medio minuto.
          </p>
        )}
      </div>
    </form>
  );
}

function CampaignCard({
  item,
  canExecute,
  onChanged,
}: {
  item: PanelCampaign;
  canExecute: boolean;
  onChanged: () => void;
}) {
  const { campaign } = item;
  const waiting = campaign.status === "open" && !campaign.matchLocked;
  const status = waiting ? { text: "Esperando el aporte", color: "bg-palette-1" } : STATUS[campaign.status];

  return (
    <li className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-2 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-3xl">
          {campaign.title}
          <span
            className={`-rotate-2 rounded-lg border-2 border-ink px-2 py-0.5 font-sans text-sm font-bold tracking-normal ${status.color}`}
          >
            {status.text}
          </span>
        </h3>
        <ShareCampaign id={campaign.id} matchLocked={campaign.matchLocked} />
      </div>
      <div className="on-dark flex flex-col gap-6 rounded-[2.5rem] border-2 border-ink bg-ink p-5 text-on-ink shadow-[8px_8px_0_var(--color-palette-1)] sm:gap-8 sm:p-10">
        <MatchMeter campaign={campaign} />
        <MatchControl item={item} canExecute={canExecute} onChanged={onChanged} />
      </div>
      <CampaignTextsForm campaign={campaign} onSaved={onChanged} />
    </li>
  );
}

const isOver = ({ campaign }: PanelCampaign) =>
  campaign.status === "released" ||
  campaign.status === "refunded" ||
  (campaign.status === "expired" && !campaign.matchLocked);

export function CampaignsManager({
  campaigns,
  canExecute,
  onChanged,
}: {
  campaigns: PanelCampaign[];
  canExecute: boolean;
  onChanged: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const current = campaigns.filter((item) => !isOver(item));
  const past = campaigns.filter(isOver);

  return (
    <div className="flex flex-col gap-8">
      {creating ? (
        <NewCampaignForm
          onCancel={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            onChanged();
          }}
        />
      ) : (
        <button type="button" onClick={() => setCreating(true)} className={`${BUTTON_INK} self-start`}>
          Crear una campaña
        </button>
      )}

      {current.length === 0 && !creating && (
        <p className="rounded-3xl border-2 border-dashed border-ink p-6 text-lg">
          No hay ninguna campaña en curso. Las donaciones de siempre siguen llegando por las
          necesidades de arriba.
        </p>
      )}
      {current.length > 0 && (
        <ul className="flex flex-col gap-12">
          {current.map((item) => (
            <CampaignCard key={item.campaign.id} item={item} canExecute={canExecute} onChanged={onChanged} />
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <details className="group rounded-3xl border-2 border-ink bg-card">
          <summary
            className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-5 font-display text-xl font-bold ${FOCUS}`}
          >
            {past.length === 1 ? "1 campaña terminada" : `${past.length} campañas terminadas`}
            <span aria-hidden="true" className="text-2xl transition-transform duration-200 group-open:rotate-45">
              +
            </span>
          </summary>
          <ul className="flex flex-col gap-12 border-t-2 border-ink p-5 sm:p-8">
            {past.map((item) => (
              <CampaignCard key={item.campaign.id} item={item} canExecute={canExecute} onChanged={onChanged} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

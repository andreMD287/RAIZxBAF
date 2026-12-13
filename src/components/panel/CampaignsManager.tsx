"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { parseCampaignDraft, type CampaignDraft } from "@/lib/campaign/create";
import { CAMPAIGN_TEXT_LIMITS } from "@/lib/campaign/edit";
import { money } from "@/lib/campaign/format";
import { campaignAnchor } from "@/lib/panel/overview";
import type { PanelCampaign } from "@/lib/panel/types";
import { MatchMeter } from "../MatchMeter";
import { BUTTON_INK, BUTTON_OUTLINE, FOCUS, LINK } from "../ui";
import { campaignStatusTag } from "./campaignStatus";
import { CampaignTextsForm } from "./CampaignTextsForm";
import { MatchControl, ShareCampaign } from "./MatchControl";
import { usePanelView } from "./PanelContext";
import { panelRequest } from "./request";

/**
 * Las campañas con contrapartida de la fundación: crear una nueva, seguir las
 * que están en curso y entregar o devolver el aporte.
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

/** Los campos en el orden en que se ven, para llevar el foco al primero que haya que corregir. */
const FIELD_ORDER: Field[] = ["title", "program", "goalAmount", "matchAmount", "deadline", "matchDonorName"];

const INPUT = `w-full rounded-xl border-2 bg-card px-3.5 py-2.5 text-base ${FOCUS}`;

/** El plazo como se lee en Colombia: "20 de diciembre de 2026, 6:00 p. m." */
const deadlineText = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "long",
    timeStyle: "short",
  });

function NewCampaignForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { expire, refresh } = usePanelView();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  /** La campaña ya revisada, mientras se le pide a la persona que confirme que la quiere crear. */
  const [checked, setChecked] = useState<CampaignDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  /** El campo que debe recibir el foco cuando el formulario vuelva a mostrarse. */
  const focusNext = useRef<Field | null>(null);

  // Al cambiar de paso el foco sigue a la persona: al resumen para que lo lea
  // antes de crear, o al campo que tiene que corregir.
  useEffect(() => {
    if (checked) summary.current?.focus();
    else if (focusNext.current) document.getElementById(`campana-nueva-${focusNext.current}`)?.focus();
    focusNext.current = null;
  }, [checked, errors]);

  function showErrors(fields: Errors, message: string) {
    focusNext.current = FIELD_ORDER.find((name) => fields[name]) ?? null;
    setChecked(null);
    setErrors(fields);
    setFormError(message);
  }

  /** Crear una campaña no se puede deshacer: primero se muestra qué se va a crear. */
  function review() {
    setFormError(null);
    const result = parseCampaignDraft(draft);
    if (!result.ok) {
      showErrors(result.errors, "Revisa los campos marcados.");
      return;
    }
    setErrors({});
    setChecked(result.draft);
  }

  function back() {
    focusNext.current = "title";
    setFormError(null);
    setChecked(null);
  }

  async function create() {
    setSaving(true);
    setFormError(null);
    const reply = await panelRequest<Field>(
      "/api/fundacion/campanas",
      "POST",
      draft,
      "No se pudo crear la campaña.",
    );
    setSaving(false);
    if (reply.expired) {
      expire();
      return;
    }
    if (!reply.ok) {
      const message = reply.error ?? "No se pudo crear la campaña.";
      if (Object.keys(reply.fields).length > 0) showErrors(reply.fields, message);
      else setFormError(message);
      // Si falló a medio camino la campaña pudo quedar creada: la lista de abajo lo dice.
      if (reply.status === 0 || reply.status >= 500) void refresh();
      return;
    }
    sileo.success({
      title: "Campaña creada",
      description: "Envíale el enlace a quien pone el aporte para que lo deje en custodia.",
      duration: 8000,
    });
    onDone();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (checked) void create();
    else review();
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
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">
          Nueva campaña con contrapartida
        </h3>
        <p className="max-w-[64ch] text-muted-foreground">
          Alguien se compromete a donar un monto si la comunidad junta otro antes de una fecha. Su
          aporte queda en custodia hasta que se cumpla la meta o venza el plazo.
        </p>
      </div>

      {checked ? (
        <div
          ref={summary}
          tabIndex={-1}
          role="group"
          aria-labelledby="campana-nueva-resumen"
          className={`flex flex-col gap-4 rounded-2xl border-2 border-ink bg-palette-2 p-4 sm:p-6 ${FOCUS}`}
        >
          <h4 id="campana-nueva-resumen" className="font-display text-xl leading-tight font-bold">
            Revisa antes de crear «{checked.title}»
          </h4>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)]">
            <dt>Meta de la comunidad</dt>
            <dd className="font-semibold tabular-nums">{money(Number(checked.goalAmount))} USDC</dd>
            <dt>Aporte de contrapartida</dt>
            <dd className="font-semibold">
              <span className="tabular-nums">{money(Number(checked.matchAmount))} USDC</span>, de{" "}
              {checked.matchDonorName}
            </dd>
            <dt>Plazo</dt>
            <dd className="font-semibold">{deadlineText(checked.deadline)}, hora de Colombia</dd>
          </dl>
          <p className="max-w-[64ch]">
            Después de crearla, la meta, el aporte y el plazo no se pueden cambiar. El nombre y los
            textos sí.
          </p>
        </div>
      ) : (
        <>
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
            La meta, el aporte y el plazo no se pueden cambiar después de crear la campaña: son la
            regla con la que la gente decide donar.
          </p>
        </>
      )}

      {formError && (
        <p role="alert" className="font-semibold text-destructive">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={BUTTON_INK}>
          {!checked ? "Crear campaña" : saving ? "Abriendo la custodia…" : "Sí, crear la campaña"}
        </button>
        <button
          type="button"
          onClick={checked ? back : onCancel}
          disabled={saving}
          className={BUTTON_OUTLINE}
        >
          {checked ? "Volver" : "Cancelar"}
        </button>
        {saving && (
          <p role="status" className="text-muted-foreground">
            Se está abriendo la custodia del aporte. Tarda cerca de medio minuto; no cierres esta
            página.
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
  onChanged: () => void | Promise<void>;
}) {
  const { campaign } = item;
  const status = campaignStatusTag(campaign);

  return (
    <li id={campaignAnchor(campaign.id)} className="flex scroll-mt-28 flex-col gap-4">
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
  onChanged: () => void | Promise<void>;
}) {
  const [creating, setCreating] = useState(false);

  // Quien llega desde un pendiente del resumen viene a una campaña en particular.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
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
          No hay ninguna campaña en curso. Las donaciones de siempre siguen llegando por las{" "}
          <Link href="/fundacion/necesidades" className={LINK}>
            necesidades publicadas en el sitio
          </Link>
          .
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

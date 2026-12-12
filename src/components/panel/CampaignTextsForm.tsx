"use client";

import { useState } from "react";
import { sileo } from "sileo";
import {
  CAMPAIGN_TEXT_LIMITS,
  type CampaignTextErrors,
  type CampaignTextField,
  type CampaignTexts,
} from "@/lib/campaign/edit";
import type { Campaign } from "@/lib/campaign/types";
import { BUTTON_INK, BUTTON_OUTLINE, FOCUS } from "../ui";

const FIELDS: { name: CampaignTextField; label: string; help: string; long?: boolean }[] = [
  {
    name: "title",
    label: "Nombre de la campaña",
    help: "Es el titular de la página de la campaña.",
  },
  {
    name: "program",
    label: "Para qué es",
    help: "Una o dos frases sobre lo que se logra con estas donaciones.",
    long: true,
  },
  {
    name: "matchDonorName",
    label: "Quién pone el aporte de contrapartida",
    help: "Como quiere aparecer esa persona o empresa. Puede ser «Un donante anónimo».",
  },
];

const INPUT = `w-full rounded-xl border-2 bg-card px-3.5 py-2.5 text-base ${FOCUS}`;

/** Formulario para que la fundación cambie los textos de su campaña. */
export function CampaignTextsForm({
  campaign,
  onSaved,
}: {
  campaign: Campaign;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<CampaignTexts>({
    title: campaign.title,
    program: campaign.program,
    matchDonorName: campaign.matchDonorName,
  });
  const [errors, setErrors] = useState<CampaignTextErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function start() {
    setValues({
      title: campaign.title,
      program: campaign.program,
      matchDonorName: campaign.matchDonorName,
    });
    setErrors({});
    setFormError(null);
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const response = await fetch("/api/fundacion/campana", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: campaign.id, ...values }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors(body.fields ?? {});
        setFormError(body.error ?? "No se pudieron guardar los cambios.");
        return;
      }
      setErrors({});
      setOpen(false);
      sileo.success({ title: "Cambios guardados", description: "Ya se ven en el sitio público." });
      onSaved();
    } catch {
      setFormError("No se pudieron guardar los cambios. Revisa tu conexión y vuelve a intentar.");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={start} className={`${BUTTON_OUTLINE} self-start`}>
        Editar los textos de la campaña
      </button>
    );
  }

  return (
    <form
      onSubmit={save}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-8"
    >
      <h3 className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">Textos de la campaña</h3>
      {FIELDS.map((field) => {
        const id = `campana-${campaign.id}-${field.name}`;
        const error = errors[field.name];
        const max = CAMPAIGN_TEXT_LIMITS[field.name];
        const shared = {
          id,
          name: field.name,
          value: values[field.name],
          maxLength: max,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": `${id}-ayuda`,
          className: `${INPUT} ${error ? "border-destructive" : "border-ink"}`,
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValues((current) => ({ ...current, [field.name]: event.target.value })),
        };
        return (
          <div key={field.name} className="flex flex-col gap-1.5">
            <label htmlFor={id} className="font-semibold">
              {field.label}
            </label>
            {field.long ? <textarea rows={3} {...shared} /> : <input type="text" {...shared} />}
            <p
              id={`${id}-ayuda`}
              className={`text-sm ${error ? "font-medium text-destructive" : "text-muted-foreground"}`}
            >
              {error ?? field.help}{" "}
              <span className="tabular-nums text-muted-foreground">
                {values[field.name].length}/{max}
              </span>
            </p>
          </div>
        );
      })}
      <p className="max-w-[62ch] text-sm text-muted-foreground">
        La meta, el plazo y el monto del aporte no se pueden cambiar: son la regla con la que la
        gente decidió donar y están escritos en el contrato.
      </p>
      {formError && (
        <p role="alert" className="font-medium text-destructive">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={BUTTON_INK}>
          {saving ? "Guardando…" : "Guardar cambios"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={saving} className={BUTTON_OUTLINE}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

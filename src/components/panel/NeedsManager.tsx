"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { money } from "@/lib/campaign/format";
import { NEED_LIMITS, type NeedErrors } from "@/lib/needs/rules";
import { GENERAL_ID, type NeedView } from "@/lib/needs/types";
import { BUTTON_INK, BUTTON_OUTLINE, FOCUS } from "../ui";

/**
 * Las necesidades para las que la fundación pide donaciones: crearlas,
 * cambiarles el texto o la meta del mes y ponerlas en pausa.
 */

interface Draft {
  title: string;
  description: string;
  monthlyGoal: string;
}

const EMPTY: Draft = { title: "", description: "", monthlyGoal: "" };
const INPUT = `w-full rounded-xl border-2 bg-card px-3.5 py-2.5 text-base ${FOCUS}`;
/** Un color por necesidad, los mismos que ve el público en el inicio. */
const COLORS = ["bg-palette-5", "bg-palette-1", "bg-palette-3", "bg-palette-4"];

async function send(method: "POST" | "PATCH", body: unknown) {
  const response = await fetch("/api/fundacion/necesidades", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, data: data as { error?: string; fields?: NeedErrors } };
}

function NeedForm({
  editing,
  onDone,
  onCancel,
}: {
  /** La necesidad que se edita; sin ella el formulario crea una nueva. */
  editing?: NeedView;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(
    editing
      ? {
          title: editing.title,
          description: editing.description,
          monthlyGoal: editing.monthlyGoal ? String(editing.monthlyGoal) : "",
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<NeedErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const prefix = editing ? `necesidad-${editing.id}` : "necesidad-nueva";

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const result = editing
        ? await send("PATCH", { id: editing.id, ...draft })
        : await send("POST", draft);
      if (!result.ok) {
        setErrors(result.data.fields ?? {});
        setFormError(result.data.error ?? "No se pudieron guardar los cambios.");
        return;
      }
      sileo.success({
        title: editing ? "Cambios guardados" : "Necesidad creada",
        description: "Ya se ve en el sitio público.",
      });
      onDone();
    } catch {
      setFormError("No se pudieron guardar los cambios. Revisa tu conexión y vuelve a intentar.");
    } finally {
      setSaving(false);
    }
  }

  const field = (name: keyof Draft) => ({
    id: `${prefix}-${name}`,
    name,
    value: draft[name],
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": `${prefix}-${name}-ayuda`,
    className: `${INPUT} ${errors[name] ? "border-destructive" : "border-ink"}`,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((current) => ({ ...current, [name]: event.target.value })),
  });
  const help = (name: keyof Draft, text: string, max?: number) => (
    <p
      id={`${prefix}-${name}-ayuda`}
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

  return (
    <form
      onSubmit={save}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border-2 border-ink bg-card p-5 shadow-hard sm:p-8"
    >
      <h3 className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">
        {editing ? `Editar «${editing.title}»` : "Nueva necesidad"}
      </h3>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${prefix}-title`} className="font-semibold">
          Para qué es
        </label>
        <input type="text" maxLength={NEED_LIMITS.title} {...field("title")} />
        {help("title", "Corto y concreto, por ejemplo «Arriendo del lugar».", NEED_LIMITS.title)}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${prefix}-description`} className="font-semibold">
          Explicación
        </label>
        <textarea rows={2} maxLength={NEED_LIMITS.description} {...field("description")} />
        {help("description", "Una frase que le cuente al donante qué se paga con esto.", NEED_LIMITS.description)}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${prefix}-monthlyGoal`} className="font-semibold">
          Cuánto hace falta al mes, en USDC
        </label>
        <input type="text" inputMode="decimal" {...field("monthlyGoal")} className={`${field("monthlyGoal").className} max-w-48`} />
        {help("monthlyGoal", "Opcional. Si la escribes, el sitio muestra cuánto falta este mes.")}
      </div>

      {formError && (
        <p role="alert" className="font-semibold text-destructive">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={BUTTON_INK}>
          {saving ? "Guardando…" : editing ? "Guardar cambios" : "Crear necesidad"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={BUTTON_OUTLINE}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function NeedsManager({ needs, onChanged }: { needs: NeedView[]; onChanged: () => void }) {
  /** Qué formulario está abierto: "new", el identificador de una necesidad o ninguno. */
  const [open, setOpen] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  async function toggle(need: NeedView) {
    setToggling(need.id);
    try {
      const result = await send("PATCH", { id: need.id, active: !need.active });
      if (!result.ok) {
        sileo.error({ title: "No se pudo cambiar", description: result.data.error ?? "Vuelve a intentar." });
        return;
      }
      sileo.success({
        title: need.active ? "Necesidad en pausa" : "Necesidad reactivada",
        description: need.active
          ? "Ya no aparece en el sitio. Lo recibido se sigue mostrando en transparencia."
          : "Vuelve a aparecer en el sitio para recibir donaciones.",
      });
      onChanged();
    } finally {
      setToggling(null);
    }
  }

  const done = () => {
    setOpen(null);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {needs.map((need, index) => {
          const general = need.id === GENERAL_ID;
          if (open === need.id) {
            return (
              <li key={need.id}>
                <NeedForm editing={need} onDone={done} onCancel={() => setOpen(null)} />
              </li>
            );
          }
          return (
            <li
              key={need.id}
              className={`flex flex-col gap-4 rounded-3xl border-2 border-ink p-5 sm:flex-row sm:items-center sm:gap-6 ${need.active ? "bg-card shadow-hard-sm" : "border-dashed bg-muted"}`}
            >
              <span
                aria-hidden="true"
                className={`hidden size-6 shrink-0 rotate-12 rounded-md border-2 border-ink sm:block ${general ? "bg-palette-2" : COLORS[index % COLORS.length]}`}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-xl leading-tight font-bold">
                  {need.title}
                  {!need.active && (
                    <span className="rounded-full border-2 border-ink px-2 py-0.5 font-sans text-xs font-bold">
                      En pausa
                    </span>
                  )}
                </h3>
                <p className="text-muted-foreground">{need.description}</p>
              </div>
              <p className="flex shrink-0 flex-col sm:items-end">
                <span className="font-display text-2xl leading-none font-extrabold tabular-nums">
                  {money(need.raisedThisMonth)}
                  {need.monthlyGoal ? ` de ${money(need.monthlyGoal)}` : ""} USDC
                </span>
                <span className="text-sm text-muted-foreground">
                  este mes. En total, {money(need.raisedTotal)} USDC
                </span>
              </p>
              {general ? (
                <p className="max-w-[22ch] shrink-0 text-sm text-muted-foreground">
                  Siempre disponible: es lo que llega sin destino.
                </p>
              ) : (
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button type="button" onClick={() => setOpen(need.id)} className={BUTTON_OUTLINE}>
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(need)}
                    disabled={toggling === need.id}
                    className={BUTTON_OUTLINE}
                  >
                    {need.active ? "Pausar" : "Reactivar"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {open === "new" ? (
        <NeedForm onDone={done} onCancel={() => setOpen(null)} />
      ) : (
        <button type="button" onClick={() => setOpen("new")} className={`${BUTTON_INK} self-start`}>
          Agregar una necesidad
        </button>
      )}
    </div>
  );
}

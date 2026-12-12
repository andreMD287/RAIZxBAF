import { GENERAL_ID, type Need } from "./types";

/** Un memo de texto de Stellar admite 28 bytes; el identificador se queda corto a propósito. */
const MAX_ID_LENGTH = 20;

export const NEED_LIMITS = { title: 50, description: 160 } as const;

/**
 * Identificador a partir del nombre: "Comida de los animales" → "COMIDA-ANIMALES".
 * Sin tildes ni signos, porque va escrito en cada donación en la red.
 */
export function needIdFrom(title: string, taken: string[]): string {
  const skip = new Set(["DE", "DEL", "LA", "LAS", "EL", "LOS", "Y", "PARA", "EN", "A"]);
  const words = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((word) => word && !skip.has(word));

  let base = "";
  for (const word of words) {
    const next = base ? `${base}-${word}` : word;
    if (next.length > MAX_ID_LENGTH) break;
    base = next;
  }
  if (!base) base = (words[0] ?? "NECESIDAD").slice(0, MAX_ID_LENGTH);

  const used = new Set([...taken, GENERAL_ID]);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, MAX_ID_LENGTH - suffix.length)}${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
}

export interface NeedInput {
  title: string;
  description: string;
  monthlyGoal: string | null;
}

export type NeedField = keyof NeedInput;
export type NeedErrors = Partial<Record<NeedField, string>>;
export type NeedInputResult =
  | { ok: true; input: NeedInput }
  | { ok: false; errors: NeedErrors };

const GOAL_PATTERN = /^\d{1,9}([.,]\d{1,2})?$/;
const clean = (value: unknown) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

/** Revisa lo que llega del formulario y devuelve la necesidad limpia o qué corregir. */
export function parseNeedInput(raw: unknown): NeedInputResult {
  const source = (raw ?? {}) as Record<string, unknown>;
  const errors: NeedErrors = {};

  const title = clean(source.title);
  if (!title) errors.title = "Escribe para qué es, por ejemplo «Arriendo del lugar».";
  else if (title.length > NEED_LIMITS.title) {
    errors.title = `El nombre tiene ${title.length} caracteres y el máximo es ${NEED_LIMITS.title}.`;
  }

  const description = clean(source.description);
  if (!description) errors.description = "Cuenta en una frase para qué sirve esta donación.";
  else if (description.length > NEED_LIMITS.description) {
    errors.description = `La descripción tiene ${description.length} caracteres y el máximo es ${NEED_LIMITS.description}.`;
  }

  // La meta mensual es opcional: vacío significa "sin meta".
  const goalText = typeof source.monthlyGoal === "number" ? String(source.monthlyGoal) : clean(source.monthlyGoal);
  let monthlyGoal: string | null = null;
  if (goalText) {
    const normalized = goalText.replace(",", ".");
    if (!GOAL_PATTERN.test(goalText) || Number(normalized) <= 0) {
      errors.monthlyGoal = "Escribe la meta en números, por ejemplo 300 o 150,50. Déjala vacía si no hay meta.";
    } else {
      monthlyGoal = String(Number(normalized));
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, input: { title, description, monthlyGoal } };
}

export function newNeed(input: NeedInput, existing: Need[], reservedIds: string[], now: Date = new Date()): Need {
  return {
    id: needIdFrom(input.title, [...existing.map((need) => need.id), ...reservedIds]),
    ...input,
    active: true,
    createdAt: now.toISOString(),
  };
}

/** Cambia los textos o la meta de una necesidad. Su identificador nunca cambia. */
export function withNeedInput(need: Need, input: NeedInput): Need {
  return { ...need, ...input };
}

export type NeedChangeResult =
  | { ok: true; need: Need }
  | { ok: false; errors: NeedErrors };

/**
 * Aplica a una necesidad lo que llega del formulario de edición. Lo que no
 * llega se queda como estaba, así que pausarla no obliga a reenviar sus textos.
 */
export function parseNeedChange(current: Need, raw: unknown): NeedChangeResult {
  const source = (raw ?? {}) as Record<string, unknown>;
  const result = parseNeedInput({
    title: source.title ?? current.title,
    description: source.description ?? current.description,
    // null o vacío quita la meta; solo si no llega se conserva la que había.
    monthlyGoal: "monthlyGoal" in source ? source.monthlyGoal : current.monthlyGoal,
  });
  if (!result.ok) return result;
  const active = typeof source.active === "boolean" ? source.active : current.active;
  return { ok: true, need: { ...withNeedInput(current, result.input), active } };
}

const BOGOTA_OFFSET_HOURS = 5;

/** Primer instante del mes en curso en hora de Colombia (UTC−5, sin horario de verano). */
export function monthStart(now: Date): Date {
  const local = new Date(now.getTime() - BOGOTA_OFFSET_HOURS * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1, BOGOTA_OFFSET_HOURS));
}

import { parseCampaignTexts, type CampaignTexts } from "./edit";
import type { CampaignConfig } from "./types";

/**
 * Reglas para crear una campaña desde el panel. La fundación escribe los
 * textos, la meta de la comunidad, el aporte de contrapartida y el plazo.
 * Después de creada, la meta, el aporte y el plazo ya no cambian: quedan
 * escritos en el contrato que retiene el aporte.
 */

/** Una campaña lista para crear: textos limpios, montos como texto y el plazo en ISO. */
export interface CampaignDraft extends CampaignTexts {
  /** Meta de la comunidad en USDC. */
  goalAmount: string;
  /** Aporte de contrapartida en USDC. */
  matchAmount: string;
  /** Plazo en ISO 8601 con la hora de Colombia, por ejemplo 2026-12-20T18:00:00-05:00. */
  deadline: string;
}

export type CampaignDraftField = keyof CampaignDraft;
export type CampaignDraftErrors = Partial<Record<CampaignDraftField, string>>;
export type CampaignDraftResult =
  | { ok: true; draft: CampaignDraft }
  | { ok: false; errors: CampaignDraftErrors };

/** Tope de la meta y del aporte, en USDC. */
export const CAMPAIGN_AMOUNT_MAX = 1_000_000;
/** El plazo debe dar tiempo de donar y no quedar abierto para siempre. */
export const CAMPAIGN_DEADLINE_MIN_HOURS = 1;
export const CAMPAIGN_DEADLINE_MAX_DAYS = 365;

const AMOUNT_PATTERN = /^\d{1,7}([.,]\d{1,2})?$/;
const DEADLINE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
/** Colombia está siempre a cinco horas de UTC: no tiene horario de verano. */
const BOGOTA_OFFSET = "-05:00";
const BOGOTA_OFFSET_MS = 5 * 3600_000;
const HOUR_MS = 3600_000;
const DAY_MS = 24 * HOUR_MS;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function parseAmount(raw: unknown, what: string): { value: string } | { error: string } {
  const written = typeof raw === "number" ? String(raw) : text(raw);
  if (!written) return { error: `Escribe ${what} en USDC.` };
  if (!AMOUNT_PATTERN.test(written)) {
    return { error: "Escribe el monto en números, con máximo dos decimales. Por ejemplo 200 o 150,50." };
  }
  const value = Number(written.replace(",", "."));
  if (value <= 0) return { error: "El monto debe ser mayor que cero." };
  if (value > CAMPAIGN_AMOUNT_MAX) {
    return { error: `El monto máximo es ${CAMPAIGN_AMOUNT_MAX.toLocaleString("es-CO")} USDC.` };
  }
  return { value: String(value) };
}

/**
 * El plazo llega como "AAAA-MM-DDTHH:mm" en hora de Colombia, que es como lo
 * entrega un campo de fecha y hora del navegador.
 */
function parseDeadline(raw: unknown, now: Date): { value: string } | { error: string } {
  const written = text(raw);
  if (!written) return { error: "Elige hasta cuándo se puede donar." };
  if (!DEADLINE_PATTERN.test(written)) return { error: "Elige una fecha y una hora válidas." };

  const iso = `${written}:00${BOGOTA_OFFSET}`;
  const time = Date.parse(iso);
  // Una fecha como 31 de febrero no debe correrse sola a marzo.
  const roundTrip = Number.isNaN(time)
    ? ""
    : new Date(time - BOGOTA_OFFSET_MS).toISOString().slice(0, 16);
  if (roundTrip !== written) return { error: "Esa fecha no existe. Elige otra." };

  if (time < now.getTime() + CAMPAIGN_DEADLINE_MIN_HOURS * HOUR_MS) {
    return { error: "El plazo debe ser al menos una hora después de ahora." };
  }
  if (time > now.getTime() + CAMPAIGN_DEADLINE_MAX_DAYS * DAY_MS) {
    return { error: "El plazo no puede ser de más de un año." };
  }
  return { value: iso };
}

/** Revisa lo que llega del formulario y devuelve la campaña lista para crear o qué corregir. */
export function parseCampaignDraft(raw: unknown, now: Date = new Date()): CampaignDraftResult {
  const source = (raw ?? {}) as Record<string, unknown>;
  const texts = parseCampaignTexts(source);
  const errors: CampaignDraftErrors = texts.ok ? {} : { ...texts.errors };

  const goal = parseAmount(source.goalAmount, "la meta de la comunidad");
  if ("error" in goal) errors.goalAmount = goal.error;
  const match = parseAmount(source.matchAmount, "el aporte de contrapartida");
  if ("error" in match) errors.matchAmount = match.error;
  const deadline = parseDeadline(source.deadline, now);
  if ("error" in deadline) errors.deadline = deadline.error;

  if (!texts.ok || "error" in goal || "error" in match || "error" in deadline) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    draft: {
      ...texts.texts,
      goalAmount: goal.value,
      matchAmount: match.value,
      deadline: deadline.value,
    },
  };
}

/** Lo que una campaña nueva toma de su entorno y no del formulario. */
export interface CampaignContext {
  id: string;
  foundationName: string;
  foundationAddress: string;
  /** Quien confirma la meta y libera el aporte. */
  verifierAddress: string;
  /** Quien puede devolver el aporte si el plazo vence. */
  resolverAddress: string;
  now: Date;
}

/**
 * La campaña tal como se guarda al crearla: sin contrato todavía, sin donante
 * conocido y sin el aporte bloqueado. Eso llega cuando el donante lo bloquea.
 */
export function newCampaignConfig(draft: CampaignDraft, context: CampaignContext): CampaignConfig {
  return {
    id: context.id,
    title: draft.title,
    foundationName: context.foundationName,
    program: draft.program,
    matchDonorName: draft.matchDonorName,
    goalAmount: draft.goalAmount,
    matchAmount: draft.matchAmount,
    startsAt: context.now.toISOString(),
    deadline: draft.deadline,
    foundationAddress: context.foundationAddress,
    matchDonorAddress: "",
    verifierAddress: context.verifierAddress,
    resolverAddress: context.resolverAddress,
    escrowContractId: null,
    events: [],
  };
}

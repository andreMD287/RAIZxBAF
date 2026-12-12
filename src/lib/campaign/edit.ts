import type { CampaignConfig } from "./types";

/**
 * Lo que la fundación puede cambiar de una campaña desde su panel: solo los
 * textos. La meta, el plazo y el aporte no se tocan una vez publicada, porque
 * son la regla con la que la gente decidió donar.
 */
export interface CampaignTexts {
  title: string;
  program: string;
  matchDonorName: string;
}

export type CampaignTextField = keyof CampaignTexts;

const LIMITS: Record<CampaignTextField, { max: number; label: string }> = {
  title: { max: 60, label: "El nombre de la campaña" },
  program: { max: 240, label: "La descripción" },
  matchDonorName: { max: 60, label: "El nombre de quien pone el aporte" },
};

export const CAMPAIGN_TEXT_LIMITS: Record<CampaignTextField, number> = {
  title: LIMITS.title.max,
  program: LIMITS.program.max,
  matchDonorName: LIMITS.matchDonorName.max,
};

export type CampaignTextErrors = Partial<Record<CampaignTextField, string>>;

export type CampaignTextsResult =
  | { ok: true; texts: CampaignTexts }
  | { ok: false; errors: CampaignTextErrors };

/** Revisa lo que llega del formulario y devuelve los textos limpios o qué corregir. */
export function parseCampaignTexts(input: unknown): CampaignTextsResult {
  const source = (input ?? {}) as Record<string, unknown>;
  const errors: CampaignTextErrors = {};
  const texts = {} as CampaignTexts;

  for (const field of Object.keys(LIMITS) as CampaignTextField[]) {
    const { max, label } = LIMITS[field];
    const raw = source[field];
    // Los saltos de línea y espacios repetidos se vuelven un solo espacio.
    const value = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
    if (!value) {
      errors[field] = `${label} no puede quedar vacío.`;
    } else if (value.length > max) {
      errors[field] = `${label} tiene ${value.length} caracteres y el máximo es ${max}.`;
    }
    texts[field] = value;
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, texts };
}

/** La campaña con los textos nuevos; todo lo demás queda igual. */
export function withCampaignTexts(config: CampaignConfig, texts: CampaignTexts): CampaignConfig {
  return { ...config, ...texts };
}

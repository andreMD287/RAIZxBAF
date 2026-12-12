import type { CampaignConfig } from "./types";

/**
 * Reglas del archivo donde se guardan las campañas, sin tocar el disco para
 * poder probarlas. El archivo guarda una lista; antes guardaba una sola
 * campaña y ese formato se sigue leyendo.
 */

export interface CampaignFile {
  campaigns: CampaignConfig[];
}

/** Lee el contenido del archivo, en el formato actual o en el anterior. */
export function parseCampaignFile(raw: string): CampaignConfig[] {
  const data = JSON.parse(raw) as CampaignFile | CampaignConfig;
  if ("campaigns" in data && Array.isArray(data.campaigns)) return data.campaigns;
  if ("id" in data && typeof data.id === "string") return [data];
  throw new Error("El archivo de campañas no tiene el formato esperado.");
}

export function serializeCampaignFile(campaigns: CampaignConfig[]): string {
  return JSON.stringify({ campaigns } satisfies CampaignFile, null, 2) + "\n";
}

/** Reemplaza la campaña con el mismo identificador o la agrega al final. */
export function upsertCampaign(
  campaigns: CampaignConfig[],
  campaign: CampaignConfig,
): CampaignConfig[] {
  const exists = campaigns.some((item) => item.id === campaign.id);
  return exists
    ? campaigns.map((item) => (item.id === campaign.id ? campaign : item))
    : [...campaigns, campaign];
}

const has = (campaign: CampaignConfig, kind: CampaignConfig["events"][number]["kind"]) =>
  campaign.events.some((event) => event.kind === kind);

/** Una campaña sigue en curso si no ha vencido y su aporte no se ha entregado ni devuelto. */
export function isRunning(campaign: CampaignConfig, now: Date): boolean {
  if (has(campaign, "match_released") || has(campaign, "match_refunded")) return false;
  return new Date(campaign.deadline).getTime() > now.getTime();
}

/**
 * La campaña que el sitio muestra primero: la más reciente que sigue en curso,
 * prefiriendo las que ya tienen su aporte bloqueado. Si ninguna está en curso,
 * la más reciente de todas.
 */
export function featuredCampaign(
  campaigns: CampaignConfig[],
  now: Date = new Date(),
): CampaignConfig | null {
  if (campaigns.length === 0) return null;
  const newestFirst = [...campaigns].sort(
    (a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt),
  );
  const running = newestFirst.filter((campaign) => isRunning(campaign, now));
  return (
    running.find((campaign) => has(campaign, "match_locked")) ?? running[0] ?? newestFirst[0]
  );
}

const ID_PREFIX = "RAIZ-";

/**
 * Identificador para una campaña nueva: RAIZ-001, RAIZ-002…
 * Es también el memo de sus donaciones, así que debe ser corto y no repetirse.
 */
export function nextCampaignId(campaigns: CampaignConfig[]): string {
  const used = campaigns
    .map((campaign) => new RegExp(`^${ID_PREFIX}(\\d+)$`).exec(campaign.id)?.[1])
    .filter((digits): digits is string => digits !== undefined)
    .map(Number);
  const next = Math.max(0, ...used) + 1;
  return `${ID_PREFIX}${String(next).padStart(3, "0")}`;
}

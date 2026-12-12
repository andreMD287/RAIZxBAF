import type { Need } from "../needs/types";
import type { CampaignConfig } from "./types";

/**
 * Reglas del archivo donde se guardan las campañas, sin tocar el disco para
 * poder probarlas. El archivo guarda una lista; antes guardaba una sola
 * campaña y ese formato se sigue leyendo.
 */

/** Todo lo que guarda el archivo: las campañas y las necesidades de la fundación. */
export interface StoreFile {
  campaigns: CampaignConfig[];
  needs: Need[];
}

/**
 * Lee el contenido del archivo en cualquiera de sus formatos: el actual, el
 * que solo traía la lista de campañas y el primero, con una sola campaña.
 */
export function parseStoreFile(raw: string): StoreFile {
  const data = JSON.parse(raw) as Partial<StoreFile> | CampaignConfig;
  if ("campaigns" in data && Array.isArray(data.campaigns)) {
    const needs = "needs" in data && Array.isArray(data.needs) ? data.needs : [];
    return { campaigns: data.campaigns, needs };
  }
  if ("id" in data && typeof data.id === "string") {
    return { campaigns: [data], needs: [] };
  }
  throw new Error("El archivo de campañas no tiene el formato esperado.");
}

export function serializeStoreFile(store: StoreFile): string {
  return JSON.stringify(store, null, 2) + "\n";
}

/** Solo las campañas del archivo, en cualquiera de sus formatos. */
export function parseCampaignFile(raw: string): CampaignConfig[] {
  return parseStoreFile(raw).campaigns;
}

export function serializeCampaignFile(campaigns: CampaignConfig[]): string {
  return serializeStoreFile({ campaigns, needs: [] });
}

/** Reemplaza la necesidad con el mismo identificador o la agrega al final. */
export function upsertNeed(needs: Need[], need: Need): Need[] {
  const exists = needs.some((item) => item.id === need.id);
  return exists ? needs.map((item) => (item.id === need.id ? need : item)) : [...needs, need];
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

/**
 * El orden en que el sitio y el panel muestran las campañas: primero las que
 * están en curso con su aporte bloqueado, luego las que ya terminaron o
 * vencieron con aporte bloqueado, y al final las que aún no lo tienen.
 * Dentro de cada grupo, la más reciente primero.
 */
export function siteOrder(campaigns: CampaignConfig[], now: Date = new Date()): CampaignConfig[] {
  const group = (campaign: CampaignConfig) => {
    if (!has(campaign, "match_locked")) return 2;
    return isRunning(campaign, now) ? 0 : 1;
  };
  return [...campaigns].sort(
    (a, b) => group(a) - group(b) || Date.parse(b.startsAt) - Date.parse(a.startsAt),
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

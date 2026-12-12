import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  featuredCampaign,
  parseCampaignFile,
  serializeCampaignFile,
  upsertCampaign,
} from "./store";
import type { CampaignConfig, CampaignEvent } from "./types";

/**
 * Las campañas se guardan en un archivo local que no se versiona:
 * cada entorno crea las suyas con `pnpm testnet:setup` o desde el panel.
 */
export const CAMPAIGN_CONFIG_FILE = "campaign.config.json";

const configPath = () => path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);

/** Todas las campañas, en el orden en que se crearon. */
export async function readCampaigns(): Promise<CampaignConfig[]> {
  let raw: string;
  try {
    raw = await readFile(configPath(), "utf8");
  } catch {
    throw new Error(
      `No existe ${CAMPAIGN_CONFIG_FILE}. Créalo con "pnpm testnet:setup".`,
    );
  }
  return parseCampaignFile(raw);
}

async function writeCampaigns(campaigns: CampaignConfig[]): Promise<void> {
  await writeFile(configPath(), serializeCampaignFile(campaigns), "utf8");
}

/**
 * Una campaña por su identificador. Sin identificador devuelve la que el
 * sitio muestra primero.
 */
export async function readCampaignConfig(id?: string): Promise<CampaignConfig> {
  const campaigns = await readCampaigns();
  const campaign = id
    ? campaigns.find((item) => item.id === id)
    : featuredCampaign(campaigns);
  if (!campaign) {
    throw new CampaignNotFoundError(id);
  }
  return campaign;
}

export class CampaignNotFoundError extends Error {
  constructor(id?: string) {
    super(id ? `No existe la campaña ${id}.` : "Todavía no hay campañas.");
    this.name = "CampaignNotFoundError";
  }
}

/** Guarda una campaña: reemplaza la que tenga su identificador o la agrega. */
export async function writeCampaignConfig(config: CampaignConfig): Promise<void> {
  const campaigns = await campaignConfigExists() ? await readCampaigns() : [];
  await writeCampaigns(upsertCampaign(campaigns, config));
}

/**
 * Cambia una campaña leyendo su versión más reciente justo antes de escribir,
 * para no pisar un cambio hecho mientras se esperaba a la red.
 */
export async function updateCampaign(
  id: string,
  change: (current: CampaignConfig) => CampaignConfig,
): Promise<CampaignConfig> {
  const campaigns = await readCampaigns();
  const current = campaigns.find((item) => item.id === id);
  if (!current) throw new CampaignNotFoundError(id);
  const updated = change(current);
  await writeCampaigns(upsertCampaign(campaigns, updated));
  return updated;
}

export async function campaignConfigExists(): Promise<boolean> {
  try {
    await readFile(configPath(), "utf8");
    return true;
  } catch {
    return false;
  }
}

/** Agrega un evento sin duplicar los que solo pueden ocurrir una vez. */
export function withEvent(
  config: CampaignConfig,
  event: CampaignEvent,
): CampaignConfig {
  const alreadyRecorded = config.events.some((e) => e.kind === event.kind);
  if (alreadyRecorded) return config;
  return { ...config, events: [...config.events, event] };
}

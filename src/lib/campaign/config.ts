import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Need } from "../needs/types";
import {
  featuredCampaign,
  parseStoreFile,
  serializeStoreFile,
  upsertCampaign,
  upsertNeed,
  type StoreFile,
} from "./store";
import type { CampaignConfig, CampaignEvent } from "./types";

/**
 * Las campañas y las necesidades se guardan en un archivo local que no se
 * versiona: cada entorno crea las suyas con `pnpm testnet:setup` o desde el panel.
 */
export const CAMPAIGN_CONFIG_FILE = "campaign.config.json";

const configPath = () => path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);

async function readStore(): Promise<StoreFile> {
  let raw: string;
  try {
    raw = await readFile(configPath(), "utf8");
  } catch {
    throw new Error(
      `No existe ${CAMPAIGN_CONFIG_FILE}. Créalo con "pnpm testnet:setup".`,
    );
  }
  return parseStoreFile(raw);
}

async function writeStore(store: StoreFile): Promise<void> {
  await writeFile(configPath(), serializeStoreFile(store), "utf8");
}

/** Todas las campañas, en el orden en que se crearon. */
export async function readCampaigns(): Promise<CampaignConfig[]> {
  return (await readStore()).campaigns;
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
  const store: StoreFile = (await campaignConfigExists())
    ? await readStore()
    : { campaigns: [], needs: [] };
  await writeStore({ ...store, campaigns: upsertCampaign(store.campaigns, config) });
}

/**
 * Cambia una campaña leyendo su versión más reciente justo antes de escribir,
 * para no pisar un cambio hecho mientras se esperaba a la red.
 */
export async function updateCampaign(
  id: string,
  change: (current: CampaignConfig) => CampaignConfig,
): Promise<CampaignConfig> {
  const store = await readStore();
  const current = store.campaigns.find((item) => item.id === id);
  if (!current) throw new CampaignNotFoundError(id);
  const updated = change(current);
  await writeStore({ ...store, campaigns: upsertCampaign(store.campaigns, updated) });
  return updated;
}

/** Todas las necesidades de la fundación, en el orden en que se crearon. */
export async function readNeeds(): Promise<Need[]> {
  return (await readStore()).needs;
}

export class NeedNotFoundError extends Error {
  constructor(id: string) {
    super(`No existe la necesidad ${id}.`);
    this.name = "NeedNotFoundError";
  }
}

/**
 * Agrega una necesidad. Recibe una función porque su identificador depende de
 * los que ya existen, y esos se leen justo antes de escribir.
 */
export async function addNeed(
  create: (existing: Need[], campaigns: CampaignConfig[]) => Need,
): Promise<Need> {
  const store = await readStore();
  const need = create(store.needs, store.campaigns);
  await writeStore({ ...store, needs: upsertNeed(store.needs, need) });
  return need;
}

/** Cambia una necesidad leyendo su versión más reciente justo antes de escribir. */
export async function updateNeed(id: string, change: (current: Need) => Need): Promise<Need> {
  const store = await readStore();
  const current = store.needs.find((item) => item.id === id);
  if (!current) throw new NeedNotFoundError(id);
  const updated = change(current);
  await writeStore({ ...store, needs: upsertNeed(store.needs, updated) });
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

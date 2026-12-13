import path from "node:path";
import { seedStore } from "../../content/seed";
import type { Need } from "../needs/types";
import { featuredCampaign, upsertCampaign, upsertNeed, type StoreFile } from "./store";
import { openStore, pickStorage, type Store } from "./storage";
import type { CampaignConfig, CampaignEvent } from "./types";

/**
 * Las campañas y las necesidades de la fundación. Al desarrollar se guardan en
 * un archivo local que no se versiona (lo crea `pnpm testnet:setup` o el
 * panel); el sitio publicado las guarda en su base de datos. Mientras no haya
 * nada guardado se leen los datos de arranque que vienen con el código.
 */
export const CAMPAIGN_CONFIG_FILE = "campaign.config.json";

const configPath = () => path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);

/** Se arma en cada uso porque los scripts cargan el entorno después de importar. */
const store = (): Store =>
  openStore(pickStorage({ env: process.env, filePath: configPath() }), seedStore);

const readStore = (): Promise<StoreFile> => store().read();
const writeStore = (next: StoreFile): Promise<void> => store().write(next);

/**
 * Lanza StoreReadOnlyError si aquí no se puede guardar. Se llama antes de
 * mover dinero o crear un contrato, para no dejar nada a medias en la red.
 */
export function assertStoreWritable(): void {
  store().assertWritable();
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
  const current = store();
  // Un archivo local que aún no existe empieza vacío: quien clona el proyecto
  // crea su propia campaña y no hereda la de los datos de arranque.
  const startsEmpty = current.kind === "file" && !(await current.exists());
  const saved: StoreFile = startsEmpty ? { campaigns: [], needs: [] } : await current.read();
  await current.write({ ...saved, campaigns: upsertCampaign(saved.campaigns, config) });
}

/**
 * Cambia una campaña leyendo su versión más reciente justo antes de escribir,
 * para no pisar un cambio hecho mientras se esperaba a la red.
 */
export async function updateCampaign(
  id: string,
  change: (current: CampaignConfig) => CampaignConfig,
): Promise<CampaignConfig> {
  const saved = await readStore();
  const current = saved.campaigns.find((item) => item.id === id);
  if (!current) throw new CampaignNotFoundError(id);
  const updated = change(current);
  await writeStore({ ...saved, campaigns: upsertCampaign(saved.campaigns, updated) });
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
  const saved = await readStore();
  const need = create(saved.needs, saved.campaigns);
  await writeStore({ ...saved, needs: upsertNeed(saved.needs, need) });
  return need;
}

/** Cambia una necesidad leyendo su versión más reciente justo antes de escribir. */
export async function updateNeed(id: string, change: (current: Need) => Need): Promise<Need> {
  const saved = await readStore();
  const current = saved.needs.find((item) => item.id === id);
  if (!current) throw new NeedNotFoundError(id);
  const updated = change(current);
  await writeStore({ ...saved, needs: upsertNeed(saved.needs, updated) });
  return updated;
}

/** Verdadero si ya se guardó algo; mientras no, se leen los datos de arranque. */
export function campaignConfigExists(): Promise<boolean> {
  return store().exists();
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

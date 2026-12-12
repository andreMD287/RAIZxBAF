import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CampaignConfig, CampaignEvent } from "./types";

/**
 * La campaña activa se guarda en un archivo local que no se versiona:
 * cada entorno crea la suya con `pnpm testnet:setup`.
 */
export const CAMPAIGN_CONFIG_FILE = "campaign.config.json";

const configPath = () => path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);

export async function readCampaignConfig(): Promise<CampaignConfig> {
  let raw: string;
  try {
    raw = await readFile(configPath(), "utf8");
  } catch {
    throw new Error(
      `No existe ${CAMPAIGN_CONFIG_FILE}. Créalo con "pnpm testnet:setup".`,
    );
  }
  return JSON.parse(raw) as CampaignConfig;
}

export async function writeCampaignConfig(config: CampaignConfig): Promise<void> {
  await writeFile(configPath(), JSON.stringify(config, null, 2) + "\n", "utf8");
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

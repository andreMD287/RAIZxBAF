import { assertStoreWritable, readCampaignConfig, updateCampaign } from "../campaign/config";
import type { Campaign } from "../campaign/types";
import { verifierKeysFromEnv } from "../panel/keys";
import { runVerifier } from "./run";

/**
 * La regla de una campaña se cumple sola: cuando la comunidad llega a la meta
 * el aporte se entrega, y cuando el plazo vence sin cumplirla se devuelve.
 * Nadie tiene que acordarse de oprimir un botón. Esto se revisa cada vez que
 * alguien abre el sitio y una vez al día aunque nadie lo abra.
 */

/** Tiempo mínimo entre dos intentos sobre la misma campaña, por si el primero sigue en curso. */
export const SETTLE_RETRY_MS = 3 * 60 * 1000;

/** Campañas cuya regla ya se puede aplicar: meta cumplida o plazo vencido, con el aporte adentro. */
export function dueForSettlement(
  campaigns: Pick<Campaign, "id" | "status" | "matchLocked">[],
): string[] {
  return campaigns
    .filter((campaign) => campaign.matchLocked)
    .filter((campaign) => campaign.status === "goal_met" || campaign.status === "expired")
    .map((campaign) => campaign.id);
}

/** Falso si hubo un intento hace muy poco: puede seguir moviendo el aporte. */
export function canAttempt(lastAttemptAt: string | undefined, now: Date): boolean {
  if (!lastAttemptAt) return true;
  const last = Date.parse(lastAttemptAt);
  return Number.isNaN(last) || now.getTime() - last >= SETTLE_RETRY_MS;
}

/** Campañas que este servidor está moviendo ahora mismo. */
const running = new Set<string>();

/**
 * Entrega o devuelve el aporte de cada campaña que ya lo tiene pendiente.
 * Nunca lanza: un fallo queda en el registro y se reintenta más tarde. Quien
 * decide qué se hace es la regla de la campaña leída de la red, no quien llama.
 */
export async function settleDueCampaigns(
  campaigns: Pick<Campaign, "id" | "status" | "matchLocked">[],
  now: Date = new Date(),
): Promise<void> {
  const due = dueForSettlement(campaigns).filter((id) => !running.has(id));
  if (due.length === 0) return;

  const keys = verifierKeysFromEnv();
  if (!keys) return;
  try {
    // Si no se puede anotar el resultado, el aporte no se mueve.
    assertStoreWritable();
  } catch {
    return;
  }

  for (const id of due) {
    running.add(id);
    try {
      const config = await readCampaignConfig(id);
      if (!canAttempt(config.settleAttemptAt, now)) continue;
      await updateCampaign(id, (latest) => ({ ...latest, settleAttemptAt: now.toISOString() }));
      const report = await runVerifier(keys, now, id);
      if (report.executed) {
        console.info(`[aporte] Campaña ${id}: ${report.action}.`, report.txUrls.join(" "));
      }
    } catch (error) {
      console.error(`[aporte] No se pudo aplicar la regla de la campaña ${id}:`, error);
    } finally {
      running.delete(id);
    }
  }
}

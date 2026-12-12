import { loadCampaign } from "@/lib/campaign/load";
import {
  lockErrorResponse,
  lockSecretsFromEnv,
  missingLockSecrets,
  textField,
} from "@/lib/match/http";
import { submitLock } from "@/lib/match/lock";

/**
 * Recibe firmada la transacción que preparó el sitio, la envía a la red y,
 * cuando la red la confirma, deja el aporte bloqueado: desde ese momento la
 * campaña recibe donaciones para su meta.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const secrets = lockSecretsFromEnv();
    if (!secrets) return missingLockSecrets();
    const locked = await submitLock(
      textField(body, "id").toUpperCase(),
      textField(body, "signedXdr"),
      (body as Record<string, unknown> | null)?.ticket,
      secrets,
    );
    return Response.json({
      txUrl: locked.txUrl,
      campaign: await loadCampaign(new Date(), locked.config.id),
    });
  } catch (error) {
    return lockErrorResponse(error);
  }
}

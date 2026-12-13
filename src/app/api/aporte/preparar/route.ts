import { assertStoreWritable } from "@/lib/campaign/config";
import { storeReadOnlyResponse } from "@/lib/campaign/store-http";
import {
  lockErrorResponse,
  lockSecretsFromEnv,
  missingLockSecrets,
  textField,
} from "@/lib/match/http";
import { prepareLock } from "@/lib/match/lock";

/**
 * Arma la transacción con la que el donante de la contrapartida bloquea su
 * aporte en la custodia de la campaña. Devuelve la transacción sin firmar y un
 * comprobante que hay que traer de vuelta al enviarla.
 */
export async function POST(request: Request) {
  try {
    // Sin dónde anotar el bloqueo no se toca el dinero de nadie.
    assertStoreWritable();
    const body = await request.json().catch(() => null);
    const secrets = lockSecretsFromEnv();
    if (!secrets) return missingLockSecrets();
    const prepared = await prepareLock(
      textField(body, "id").toUpperCase(),
      textField(body, "donor"),
      secrets,
    );
    return Response.json(prepared);
  } catch (error) {
    return storeReadOnlyResponse(error, "public") ?? lockErrorResponse(error);
  }
}

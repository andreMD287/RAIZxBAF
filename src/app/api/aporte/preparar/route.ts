import {
  lockErrorResponse,
  lockSecretsFromEnv,
  missingLockSecrets,
  textField,
} from "@/lib/match/http";
import { prepareLock } from "@/lib/match/lock";

/**
 * Arma la transacción con la que el donante de la contrapartida bloquea su
 * aporte en el contrato de la campaña. Devuelve la transacción sin firmar y un
 * comprobante que hay que traer de vuelta al enviarla.
 */
export async function POST(request: Request) {
  try {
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
    return lockErrorResponse(error);
  }
}

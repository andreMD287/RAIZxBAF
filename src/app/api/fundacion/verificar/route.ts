import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { assertStoreWritable, CampaignNotFoundError } from "@/lib/campaign/config";
import { storeReadOnlyResponse } from "@/lib/campaign/store-http";
import { PUBLIC_MESSAGES, publicError } from "@/lib/http/public-error";
import { verifierKeysFromEnv } from "@/lib/panel/keys";
import type { VerifyResult } from "@/lib/panel/types";
import { runVerifier } from "@/lib/verifier/run";

/**
 * La fundación pide verificar la meta de una campaña (la del "id" que llega,
 * o la que el sitio muestra primero). El servidor lee las donaciones en la red
 * y solo mueve el aporte si la regla de la campaña lo permite: pedirlo antes
 * de tiempo no cambia nada.
 */
export async function POST(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    // Antes de mover el aporte: si no se puede anotar el resultado, no se mueve.
    assertStoreWritable();
    const keys = verifierKeysFromEnv();
    if (!keys) {
      const error = publicError(
        "Faltan las llaves para mover el aporte: TRUSTLESS_API_KEY, VERIFIER_SECRET o RESOLVER_SECRET.",
        "api/fundacion/verificar",
        PUBLIC_MESSAGES.unavailablePanel,
      );
      return Response.json({ error }, { status: 503 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const id = typeof body?.id === "string" && body.id.trim() ? body.id.trim().toUpperCase() : undefined;
    const report = await runVerifier(keys, new Date(), id);
    const result: VerifyResult = {
      action: report.action,
      executed: report.executed,
      txUrls: report.txUrls,
    };
    return Response.json(result);
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    const readOnly = storeReadOnlyResponse(error);
    if (readOnly) return readOnly;
    // El fallo pudo llegar con el aporte ya en camino: no se invita a repetir sin mirar antes cómo quedó.
    const message = publicError(
      error,
      "api/fundacion/verificar",
      "No pudimos terminar de verificar la meta. Recarga la página y revisa cómo quedó la campaña antes de volver a intentar.",
    );
    return Response.json({ error: message }, { status: 502 });
  }
}

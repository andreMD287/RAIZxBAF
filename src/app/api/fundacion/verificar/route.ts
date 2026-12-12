import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { verifierKeysFromEnv } from "@/lib/panel/keys";
import type { VerifyResult } from "@/lib/panel/types";
import { runVerifier } from "@/lib/verifier/run";

/**
 * La fundación pide verificar la meta. El servidor lee las donaciones en la red
 * y solo mueve el aporte si la regla de la campaña lo permite: pedirlo antes de
 * tiempo no cambia nada.
 */
export async function POST() {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const keys = verifierKeysFromEnv();
    if (!keys) {
      return Response.json(
        { error: "Al servidor le faltan las llaves para mover el aporte." },
        { status: 503 },
      );
    }
    const report = await runVerifier(keys);
    const result: VerifyResult = {
      action: report.action,
      executed: report.executed,
      txUrls: report.txUrls,
    };
    return Response.json(result);
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: `No se pudo verificar la meta: ${message}` }, { status: 502 });
  }
}

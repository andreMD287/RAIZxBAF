import { sessionSecret } from "../auth/server";
import { LockError, type LockSecrets } from "./lock";

/** Las llaves que necesita el servidor para bloquear un aporte, o null si falta alguna. */
export function lockSecretsFromEnv(): LockSecrets | null {
  const apiKey = process.env.TRUSTLESS_API_KEY;
  if (!apiKey) return null;
  try {
    return { apiKey, ticketSecret: sessionSecret() };
  } catch {
    return null;
  }
}

export function missingLockSecrets(): Response {
  return Response.json(
    { error: "Al servidor le faltan las llaves para bloquear el aporte.", code: "not_configured" },
    { status: 503 },
  );
}

/** Lee un texto del cuerpo de la petición; vacío si no viene. */
export function textField(body: unknown, field: string): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  return typeof value === "string" ? value.trim() : "";
}

/** Convierte cualquier fallo del bloqueo en una respuesta que la interfaz puede mostrar. */
export function lockErrorResponse(error: unknown): Response {
  if (error instanceof LockError) {
    return Response.json({ error: error.message, code: error.code }, { status: 400 });
  }
  console.error(error);
  return Response.json(
    { error: "No pudimos bloquear el aporte. Intenta de nuevo en un momento.", code: "unexpected" },
    { status: 500 },
  );
}

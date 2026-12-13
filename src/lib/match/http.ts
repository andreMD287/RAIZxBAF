import { sessionSecret } from "../auth/server";
import { PUBLIC_MESSAGES, publicError } from "../http/public-error";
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

/** Qué le falta al servidor lo lee quien mantiene el sitio en el registro; al donante no le sirve. */
export function missingLockSecrets(): Response {
  const error = publicError(
    "Falta TRUSTLESS_API_KEY, o falta con qué sellar los comprobantes (SESSION_SECRET o VERIFIER_SECRET).",
    "aporte",
    PUBLIC_MESSAGES.unavailable,
  );
  return Response.json({ error, code: "not_configured" }, { status: 503 });
}

/** Lee un texto del cuerpo de la petición; vacío si no viene. */
export function textField(body: unknown, field: string): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  return typeof value === "string" ? value.trim() : "";
}

export interface LockFailureContext {
  /**
   * Verdadero si el fallo pudo llegar después de mandar el aporte firmado a la
   * red. Ahí no se sabe si entró: la respuesta pudo tardar o perderse.
   */
  sent?: boolean;
}

/** Convierte cualquier fallo del bloqueo en una respuesta que la interfaz puede mostrar. */
export function lockErrorResponse(
  error: unknown,
  { sent = false }: LockFailureContext = {},
): Response {
  if (error instanceof LockError) {
    return Response.json({ error: error.message, code: error.code }, { status: 400 });
  }
  // Sin respuesta clara de la red no se afirma que no pasó nada: un segundo intento podría poner el aporte dos veces.
  const message = sent
    ? "No pudimos confirmar el bloqueo del aporte. Antes de volver a intentar, revisa en tu billetera si el monto ya salió."
    : "No pudimos preparar el bloqueo del aporte. Vuelve a intentar en un momento.";
  return Response.json({ error: publicError(error, "aporte", message), code: "unexpected" }, { status: 500 });
}

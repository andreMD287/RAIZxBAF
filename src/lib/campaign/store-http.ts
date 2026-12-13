import { PUBLIC_MESSAGES, publicError } from "../http/public-error";
import { StoreReadOnlyError } from "./storage";

/**
 * Respuesta para cuando el sitio está publicado sin base de datos y alguien
 * intenta guardar algo. Devuelve null si el error es de otra cosa.
 *
 * Qué falta por conectar queda en el registro del servidor. `audience` dice
 * quién lo va a leer: el equipo de la fundación en su panel puede avisarle a
 * quien administra el sitio; a un visitante solo le sirve saber que vuelva luego.
 */
export function storeReadOnlyResponse(
  error: unknown,
  audience: "panel" | "public" = "panel",
): Response | null {
  if (!(error instanceof StoreReadOnlyError)) return null;
  const message = publicError(
    "El sitio no tiene dónde guardar: falta conectar su base de datos.",
    "almacén",
    audience === "panel" ? PUBLIC_MESSAGES.unavailablePanel : PUBLIC_MESSAGES.unavailable,
  );
  return Response.json({ error: message, code: "store_read_only" }, { status: 503 });
}

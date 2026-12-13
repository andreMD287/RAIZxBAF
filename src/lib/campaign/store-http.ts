import { StoreReadOnlyError } from "./storage";

/**
 * Respuesta para cuando el sitio está publicado sin base de datos y alguien
 * intenta guardar algo. Devuelve null si el error es de otra cosa.
 */
export function storeReadOnlyResponse(error: unknown): Response | null {
  if (!(error instanceof StoreReadOnlyError)) return null;
  return Response.json({ error: error.message, code: "store_read_only" }, { status: 503 });
}

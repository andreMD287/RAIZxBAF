/**
 * Cómo le habla el panel al servidor. Todas las acciones pasan por aquí para
 * que una sesión vencida o una falla de conexión se traten igual en todas partes.
 */

export const SESSION_EXPIRED = "Tu sesión venció. Inicia sesión de nuevo.";
/** Lo que se dice cuando el sitio todavía no puede hacer algo que el panel ofrece. */
export const UNAVAILABLE =
  "Por ahora no se puede hacer esto desde el sitio. Escríbele a quien lo administra.";

export interface PanelReply<Field extends string = string> {
  ok: boolean;
  /** El código con el que respondió el servidor; 0 si no se pudo llegar a él. */
  status: number;
  /** Verdadero si la sesión venció: el panel debe pedir que se inicie de nuevo. */
  expired: boolean;
  /** Qué decirle a la persona si no salió bien. */
  error: string | null;
  /** Qué corregir en cada campo del formulario, si es el caso. */
  fields: Partial<Record<Field, string>>;
  /** Lo que respondió el servidor cuando sí salió bien. */
  data: unknown;
}

/**
 * Envía una acción del panel. El servidor ya responde con un texto escrito
 * para la persona; `fallback` es lo que se dice si no llegó ninguno.
 */
export async function panelRequest<Field extends string = string>(
  path: string,
  method: "POST" | "PATCH",
  body: unknown,
  fallback: string,
): Promise<PanelReply<Field>> {
  const failed = (
    status: number,
    error: string,
    extra: Partial<PanelReply<Field>> = {},
  ): PanelReply<Field> => ({ ok: false, status, expired: false, error, fields: {}, data: null, ...extra });

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return failed(0, `${fallback} Revisa tu conexión y vuelve a intentar.`);
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    fields?: Partial<Record<Field, string>>;
  };
  const { status } = response;
  if (response.ok) return { ok: true, status, expired: false, error: null, fields: {}, data };
  if (status === 401) return failed(status, SESSION_EXPIRED, { expired: true });
  return failed(status, data.error ?? fallback, { fields: data.fields ?? {} });
}

/**
 * Lo que se le dice a una persona cuando algo falla por dentro. El detalle (qué
 * servicio no respondió, qué falta por configurar) queda en el registro del
 * servidor, para quien mantiene el sitio. A la pantalla solo llega un texto que
 * la persona entiende y con el que sabe qué hacer.
 */
export const PUBLIC_MESSAGES = {
  /** No se pudo leer algo que se iba a mostrar. */
  load: "No pudimos cargar esta información. Vuelve a intentar en un momento.",
  /** No se pudo guardar un cambio. */
  save: "No pudimos guardar los cambios. Vuelve a intentar en un momento.",
  /** Al sitio le falta algo para ofrecer esto. Lo lee cualquier visitante. */
  unavailable: "Esto no está disponible en este momento. Vuelve a intentar más tarde.",
  /** Lo mismo, cuando lo lee el equipo de la fundación en su panel. */
  unavailablePanel:
    "Por ahora no se puede hacer esto desde el sitio. Escríbele a quien lo administra.",
  /** A la petición le falta un dato que la página siempre envía. */
  incomplete: "La solicitud llegó incompleta. Recarga la página y vuelve a intentar.",
} as const;

/**
 * Anota el fallo en el registro del servidor y devuelve el texto que sí puede
 * ir a la pantalla. El mensaje del error nunca se devuelve: puede nombrar
 * servicios, direcciones o pasos que solo le sirven a quien mantiene el sitio.
 *
 * `context` dice dónde ocurrió, para encontrarlo en el registro. Los errores
 * que ya traen un mensaje escrito para la persona no pasan por aquí: cada ruta
 * los reconoce por su clase y muestra ese mensaje.
 */
export function publicError(
  error: unknown,
  context: string,
  message: string = PUBLIC_MESSAGES.load,
): string {
  console.error(`[${context}]`, error);
  return message;
}

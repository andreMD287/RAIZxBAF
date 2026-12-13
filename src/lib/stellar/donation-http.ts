import { PUBLIC_MESSAGES } from "../http/public-error";
import { DonationError } from "./donation-tx";

interface ResultCodes {
  transaction?: string;
  operations?: string[];
}

interface HorizonSubmitError {
  response?: { data?: { extras?: { result_codes?: ResultCodes } } };
}

/** Los códigos con que la red explica un rechazo, o null si el fallo fue otra cosa. */
export function rejectionCodes(error: unknown): ResultCodes | null {
  return (error as HorizonSubmitError | null)?.response?.data?.extras?.result_codes ?? null;
}

/**
 * Explica en palabras del donante por qué la red rechazó la donación. Los
 * códigos de la red nunca van en el texto: quedan en el registro del servidor.
 */
export function rejectionMessage(codes: ResultCodes): string {
  const operations = codes.operations ?? [];
  if (codes.transaction === "tx_too_late") {
    return "Pasó demasiado tiempo antes de firmar. Vuelve a intentar la donación.";
  }
  if (codes.transaction === "tx_bad_seq") {
    return "Tu billetera hizo otro movimiento mientras tanto. Vuelve a intentar la donación.";
  }
  if (codes.transaction === "tx_bad_auth") {
    return "La red no reconoció la firma de tu billetera. En «Cómo donar» está cómo dejarla lista para donar.";
  }
  if (codes.transaction === "tx_insufficient_balance") {
    return "A tu billetera le falta saldo para cubrir el costo del envío. En «Cómo donar» está el paso a paso.";
  }
  if (operations.includes("op_underfunded")) {
    return "Tu billetera no tiene suficiente USDC para esta donación. Baja el monto o agrega saldo y vuelve a intentar.";
  }
  if (operations.includes("op_src_no_trust")) {
    return "Tu billetera todavía no tiene USDC activado. En «Cómo donar» está cómo activarlo.";
  }
  // Lo demás no lo arregla el donante (por ejemplo, que la cuenta que recibe no pueda recibir USDC).
  return "La red no aceptó la donación, así que el monto no salió de tu billetera. Vuelve a intentar en un momento.";
}

export interface DonationFailureContext {
  /**
   * Verdadero si el fallo llegó después de mandar la donación firmada a la
   * red. Ahí no se sabe si entró: la respuesta pudo tardar o perderse.
   */
  sent?: boolean;
}

/** Convierte cualquier fallo del flujo de donación en una respuesta que la interfaz puede mostrar. */
export function donationErrorResponse(
  error: unknown,
  { sent = false }: DonationFailureContext = {},
): Response {
  if (error instanceof DonationError) {
    if (error.detail) console.error("[donación]", error.detail);
    return Response.json({ error: error.message, code: error.code }, { status: 400 });
  }
  const codes = rejectionCodes(error);
  if (codes) {
    console.error("[donación] La red rechazó la transacción:", JSON.stringify(codes));
    return Response.json(
      { error: rejectionMessage(codes), code: "rejected_by_network" },
      { status: 400 },
    );
  }
  console.error("[donación]", error);
  // Sin respuesta clara de la red no se afirma que no pasó nada: un segundo intento podría donar dos veces.
  const message = sent
    ? "No pudimos confirmar la donación. Antes de volver a intentar, revisa en tu billetera si el monto ya salió."
    : "No pudimos procesar la donación. Vuelve a intentar en un momento.";
  return Response.json({ error: message, code: "unexpected" }, { status: 500 });
}

/** Lee un campo de texto obligatorio del cuerpo de la petición. */
export function requiredText(body: unknown, field: string): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new DonationError(
      "invalid_transaction",
      PUBLIC_MESSAGES.incomplete,
      `A la petición le falta el dato "${field}".`,
    );
  }
  return value.trim();
}

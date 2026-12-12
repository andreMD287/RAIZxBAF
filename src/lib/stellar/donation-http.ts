import { DonationError } from "./donation-tx";

interface HorizonSubmitError {
  response?: { data?: { extras?: { result_codes?: { transaction?: string; operations?: string[] } } } };
}

/** Explica en palabras del donante por qué la red rechazó la transacción. */
function horizonRejection(error: unknown): string | null {
  const codes = (error as HorizonSubmitError).response?.data?.extras?.result_codes;
  if (!codes) return null;
  if (codes.transaction === "tx_too_late") {
    return "Pasó demasiado tiempo antes de firmar. Vuelve a intentar la donación.";
  }
  if (codes.transaction === "tx_bad_seq") {
    return "Tu wallet hizo otro movimiento mientras tanto. Vuelve a intentar la donación.";
  }
  if (codes.operations?.includes("op_underfunded")) {
    return "Tu wallet no tiene suficiente USDC para esta donación.";
  }
  const detail = [codes.transaction, ...(codes.operations ?? [])].filter(Boolean).join(", ");
  return `La red rechazó la transacción (${detail}).`;
}

/** Convierte cualquier fallo del flujo de donación en una respuesta que la interfaz puede mostrar. */
export function donationErrorResponse(error: unknown): Response {
  if (error instanceof DonationError) {
    return Response.json({ error: error.message, code: error.code }, { status: 400 });
  }
  const rejection = horizonRejection(error);
  if (rejection) {
    return Response.json({ error: rejection, code: "rejected_by_network" }, { status: 400 });
  }
  console.error(error);
  return Response.json(
    { error: "No pudimos procesar la donación. Intenta de nuevo en un momento.", code: "unexpected" },
    { status: 500 },
  );
}

/** Lee un campo de texto obligatorio del cuerpo de la petición. */
export function requiredText(body: unknown, field: string): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new DonationError("invalid_transaction", `Falta el dato "${field}".`);
  }
  return value.trim();
}

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Comprobante que el servidor entrega junto con la transacción que preparó
 * para bloquear un aporte. Al recibirla firmada, el comprobante demuestra que
 * es exactamente la que el servidor armó, para esa campaña y esa wallet: nadie
 * puede cambiarla por otra antes de enviarla.
 */

export interface LockTicketData {
  campaignId: string;
  /** Hash de la transacción preparada, en hexadecimal. */
  txHash: string;
  /** Wallet para la que se preparó la transacción. */
  donor: string;
}

function seal(data: LockTicketData, secret: string): string {
  return createHmac("sha256", secret)
    .update(`aporte:${data.campaignId}:${data.txHash}:${data.donor}`)
    .digest("hex");
}

/** El comprobante lleva a la vista la wallet y, sellado, el resto. */
export function createLockTicket(data: LockTicketData, secret: string): string {
  return `${data.donor}.${seal(data, secret)}`;
}

/**
 * Devuelve la wallet para la que se preparó la transacción si el comprobante
 * corresponde a esa campaña y a esa transacción; si no, null.
 */
export function readLockTicket(
  ticket: unknown,
  expected: Pick<LockTicketData, "campaignId" | "txHash">,
  secret: string,
): string | null {
  if (typeof ticket !== "string") return null;
  const [donor, signature, ...rest] = ticket.split(".");
  if (!donor || !signature || rest.length > 0) return null;
  const given = Buffer.from(signature, "utf8");
  const wanted = Buffer.from(seal({ ...expected, donor }, secret), "utf8");
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  return donor;
}

import { TransactionBuilder, type Keypair } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE } from "../../src/lib/stellar/network";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

/** Envía JSON al servidor local, con la cookie de sesión si se pasa. */
export async function sendJson(
  method: "POST" | "PATCH",
  path: string,
  body: unknown,
  cookie?: string,
): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
}

/** Detiene la prueba con un mensaje claro si algo no se cumple. */
export function expect(condition: boolean, message: string): void {
  if (!condition) throw new Error(`Falló: ${message}`);
  console.log(`  bien: ${message}`);
}

/**
 * Abre la sesión de la fundación igual que lo hace el sitio: pide el reto,
 * lo firma con su billetera y lo devuelve. Entrega la cookie de sesión.
 */
export async function openFoundationSession(foundation: Keypair): Promise<string> {
  const challenge = await sendJson("POST", "/api/fundacion/reto", { address: foundation.publicKey() });
  if (!challenge.ok) throw new Error(`El servidor no entregó el reto (${challenge.status}).`);
  const { xdr } = (await challenge.json()) as { xdr: string };
  const tx = TransactionBuilder.fromXDR(xdr, NETWORK_PASSPHRASE);
  tx.sign(foundation);
  const opened = await sendJson("POST", "/api/fundacion/sesion", { xdr: tx.toXDR() });
  if (!opened.ok) throw new Error(`El servidor no abrió la sesión (${opened.status}).`);
  return (opened.headers.get("set-cookie") ?? "").split(";")[0];
}

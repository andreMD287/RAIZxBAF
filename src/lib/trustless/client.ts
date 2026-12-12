import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE } from "../stellar/network";

/** API de Trustless Work para testnet. */
export const TRUSTLESS_TESTNET_URL = "https://dev.api.trustlesswork.com";

export class TrustlessWorkError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly path: string,
  ) {
    super(message);
    this.name = "TrustlessWorkError";
  }
}

export interface TrustlessClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export function createTrustlessClient(
  apiKey: string,
  baseUrl: string = TRUSTLESS_TESTNET_URL,
): TrustlessClient {
  async function request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
    });
    const text = await response.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      // La API a veces responde texto plano en los errores.
    }
    if (!response.ok) {
      const detail =
        typeof body === "object" && body !== null && "message" in body
          ? String((body as { message: unknown }).message)
          : text.slice(0, 300);
      throw new TrustlessWorkError(
        `Trustless Work respondió ${response.status} en ${path}: ${detail}`,
        response.status,
        path,
      );
    }
    return body as T;
  }

  return {
    get: (path, query) => {
      const search = query ? `?${new URLSearchParams(query)}` : "";
      return request(`${path}${search}`, { method: "GET" });
    },
    post: (path, body) =>
      request(path, { method: "POST", body: JSON.stringify(body) }),
  };
}

interface UnsignedResponse {
  unsignedTransaction?: string;
}

export interface SentTransaction<T = unknown> {
  /** Hash de la transacción, calculado localmente antes de enviarla. */
  hash: string;
  response: T;
}

/**
 * Cada acción de Trustless Work devuelve una transacción sin firmar.
 * Aquí se firma con la llave del rol correspondiente y se envía a la red.
 */
export async function signAndSend<T = unknown>(
  client: TrustlessClient,
  path: string,
  body: unknown,
  signer: Keypair,
): Promise<SentTransaction<T>> {
  const { unsignedTransaction } = await client.post<UnsignedResponse>(path, body);
  if (!unsignedTransaction) {
    throw new TrustlessWorkError(
      `Trustless Work no devolvió una transacción para firmar en ${path}`,
      200,
      path,
    );
  }
  const tx = TransactionBuilder.fromXDR(unsignedTransaction, NETWORK_PASSPHRASE);
  tx.sign(signer);
  const response = await client.post<T>("/helper/send-transaction", {
    signedXdr: tx.toXDR(),
  });
  return { hash: Buffer.from(tx.hash()).toString("hex"), response };
}

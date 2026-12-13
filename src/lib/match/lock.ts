import { FeeBumpTransaction, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import {
  CampaignNotFoundError,
  readCampaignConfig,
  updateCampaign,
  withEvent,
} from "../campaign/config";
import { stroopsToAmount, toStroops } from "../campaign/money";
import type { CampaignConfig } from "../campaign/types";
import { PUBLIC_MESSAGES } from "../http/public-error";
import { explorerTxUrl, HORIZON_URL, NETWORK_PASSPHRASE, USDC_ISSUER } from "../stellar/network";
import { createTrustlessClient, TrustlessWorkError } from "../trustless/client";
import { createLockTicket, readLockTicket } from "./ticket";

/**
 * El donante de la contrapartida bloquea su aporte desde el sitio, con su
 * propia billetera. El servidor arma la transacción, la billetera la firma y el
 * servidor la envía; el aporte solo se da por bloqueado cuando la red confirma
 * la transacción. Quien lo bloquea primero queda como donante de la campaña.
 */

export type LockErrorCode =
  | "unknown_campaign"
  | "already_locked"
  | "expired"
  | "invalid_donor"
  | "cannot_prepare"
  | "bad_ticket"
  | "not_confirmed";

/** Error con un mensaje que se le puede mostrar tal cual al donante. */
export class LockError extends Error {
  constructor(
    readonly code: LockErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "LockError";
  }
}

export interface LockSecrets {
  /** Llave de la API de Trustless Work. */
  apiKey: string;
  /** Llave con la que el servidor sella lo que prepara. */
  ticketSecret: string;
}

export interface PreparedLock {
  /** Transacción sin firmar para la billetera del donante. */
  xdr: string;
  /** Comprobante que hay que devolver junto con la transacción firmada. */
  ticket: string;
}

export interface ConfirmedLock {
  txHash: string;
  txUrl: string;
  config: CampaignConfig;
}

const FUND_PATH = "/escrow/single-release/fund-escrow";
const isLocked = (config: CampaignConfig) =>
  config.events.some((event) => event.kind === "match_locked");

async function campaignToLock(id: string, now: Date): Promise<CampaignConfig> {
  const unknown = () =>
    new LockError("unknown_campaign", "Esa campaña no existe. Revisa el enlace que te compartieron.");
  // Sin identificador no se elige una campaña por el donante: tiene que decir cuál.
  if (!id) throw unknown();
  let config: CampaignConfig;
  try {
    config = await readCampaignConfig(id);
  } catch (error) {
    if (error instanceof CampaignNotFoundError) throw unknown();
    throw error;
  }
  if (isLocked(config)) {
    throw new LockError("already_locked", "El aporte de esta campaña ya está bloqueado.");
  }
  if (new Date(config.deadline).getTime() <= now.getTime()) {
    throw new LockError("expired", "El plazo de esta campaña ya venció, así que no se puede bloquear su aporte.");
  }
  if (!config.escrowContractId) {
    // No lo arregla quien dona: es algo que le falta a la campaña en el sitio.
    console.error(`[aporte] La campaña ${config.id} no tiene el contrato que retiene el aporte.`);
    throw new LockError("cannot_prepare", PUBLIC_MESSAGES.unavailable);
  }
  return config;
}

interface HorizonAccount {
  balances: { asset_code?: string; asset_issuer?: string; balance: string }[];
}

/** Antes de armar la transacción se revisa que la billetera pueda pagar el aporte. */
async function checkDonorCanPay(donor: string, matchAmount: string): Promise<void> {
  const response = await fetch(`${HORIZON_URL}/accounts/${donor}`, { cache: "no-store" });
  if (response.status === 404) {
    throw new LockError(
      "cannot_prepare",
      "Esta billetera todavía no está lista para poner el aporte. En «Cómo donar» está el paso a paso.",
    );
  }
  if (!response.ok) throw new Error(`Horizon respondió ${response.status} al leer la billetera`);
  const account = (await response.json()) as HorizonAccount;
  const usdc = account.balances.find(
    (balance) => balance.asset_code === "USDC" && balance.asset_issuer === USDC_ISSUER,
  );
  if (!usdc) {
    throw new LockError(
      "cannot_prepare",
      "Tu billetera todavía no tiene USDC activado. En «Cómo donar» está cómo activarlo.",
    );
  }
  const needed = toStroops(matchAmount);
  if (toStroops(usdc.balance) < needed) {
    throw new LockError(
      "cannot_prepare",
      `Tu billetera tiene ${Number(usdc.balance)} USDC y el aporte es de ${Number(stroopsToAmount(needed))} USDC. Agrega saldo y vuelve a intentar.`,
    );
  }
}

/** Arma la transacción con la que la billetera del donante bloquea el aporte. */
export async function prepareLock(
  id: string,
  donor: string,
  secrets: LockSecrets,
  now: Date = new Date(),
): Promise<PreparedLock> {
  const config = await campaignToLock(id, now);
  if (!StrKey.isValidEd25519PublicKey(donor)) {
    throw new LockError("invalid_donor", "La dirección de la billetera no es válida.");
  }
  if (donor === config.foundationAddress) {
    throw new LockError(
      "invalid_donor",
      "El aporte lo bloquea quien lo pone, no la fundación que lo va a recibir. Conecta la billetera del donante.",
    );
  }
  await checkDonorCanPay(donor, config.matchAmount);

  let unsigned: string | undefined;
  try {
    const client = createTrustlessClient(secrets.apiKey);
    const response = await client.post<{ unsignedTransaction?: string }>(FUND_PATH, {
      contractId: config.escrowContractId,
      signer: donor,
      amount: Number(config.matchAmount),
    });
    unsigned = response.unsignedTransaction;
  } catch (error) {
    if (!(error instanceof TrustlessWorkError)) throw error;
    console.error(error);
  }
  if (!unsigned) {
    throw new LockError(
      "cannot_prepare",
      "No pudimos preparar el bloqueo del aporte. Revisa que tu billetera tenga USDC activado y saldo suficiente; en «Cómo donar» está el paso a paso.",
    );
  }

  const tx = TransactionBuilder.fromXDR(unsigned, NETWORK_PASSPHRASE);
  const txHash = Buffer.from(tx.hash()).toString("hex");
  return {
    xdr: unsigned,
    ticket: createLockTicket({ campaignId: config.id, txHash, donor }, secrets.ticketSecret),
  };
}

const CONFIRM_ATTEMPTS = 8;
const CONFIRM_WAIT_MS = 1500;

/**
 * Lo que dice la red de la transacción: que salió bien, que la rechazó, o
 * nada todavía. "Sin respuesta" no es un no: puede quedar registrada después.
 */
type NetworkAnswer = "confirmed" | "rejected" | "unknown";

/** Pregunta a la red si la transacción quedó registrada y salió bien. */
async function askNetwork(txHash: string): Promise<NetworkAnswer> {
  for (let attempt = 0; attempt < CONFIRM_ATTEMPTS; attempt++) {
    const response = await fetch(`${HORIZON_URL}/transactions/${txHash}`, { cache: "no-store" });
    if (response.ok) {
      const body = (await response.json()) as { successful?: boolean };
      return body.successful === true ? "confirmed" : "rejected";
    }
    if (response.status !== 404) {
      throw new Error(`Horizon respondió ${response.status} al confirmar el aporte`);
    }
    await new Promise((resolve) => setTimeout(resolve, CONFIRM_WAIT_MS));
  }
  return "unknown";
}

/**
 * Las campañas con un bloqueo en camino. Vive fuera del módulo para que
 * sobreviva cuando el servidor de desarrollo recarga el código.
 */
const inFlight = globalThis as typeof globalThis & { raizLockingCampaigns?: Set<string> };

/**
 * Recibe la transacción firmada, comprueba que es la que el servidor preparó,
 * la envía y, solo cuando la red la confirma, deja el aporte como bloqueado.
 */
export async function submitLock(
  id: string,
  signedXdr: string,
  ticket: unknown,
  secrets: LockSecrets,
  now: Date = new Date(),
): Promise<ConfirmedLock> {
  const badTicket = () =>
    new LockError(
      "bad_ticket",
      "La transacción firmada no es la que preparó el sitio. Vuelve a empezar el bloqueo del aporte.",
    );

  let txHash: string;
  try {
    const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
    if (tx instanceof FeeBumpTransaction || tx.signatures.length === 0) throw badTicket();
    txHash = Buffer.from(tx.hash()).toString("hex");
  } catch {
    throw badTicket();
  }

  const config = await campaignToLock(id, now);
  const donor = readLockTicket(ticket, { campaignId: config.id, txHash }, secrets.ticketSecret);
  if (!donor) throw badTicket();

  // Un bloqueo a la vez por campaña: dos envíos seguidos no deben pagar el aporte dos veces.
  const locking = (inFlight.raizLockingCampaigns ??= new Set<string>());
  if (locking.has(config.id)) {
    throw new LockError("already_locked", "Ya se está bloqueando el aporte de esta campaña. Espera un momento.");
  }
  locking.add(config.id);
  try {
    try {
      const client = createTrustlessClient(secrets.apiKey);
      await client.post("/helper/send-transaction", { signedXdr });
    } catch (error) {
      if (!(error instanceof TrustlessWorkError)) throw error;
      // Puede fallar el aviso y aun así haber llegado a la red: manda lo que diga la red.
      console.error(error);
    }

    const answer = await askNetwork(txHash);
    if (answer === "rejected") {
      throw new LockError(
        "not_confirmed",
        "La red no aceptó el bloqueo del aporte, así que el monto no salió de tu billetera. Revisa que tenga el USDC del aporte y vuelve a intentar.",
      );
    }
    if (answer === "unknown") {
      // Pudo tardar y entrar después: no se afirma que no se movió nada, porque un segundo intento pondría el aporte dos veces.
      console.error(`[aporte] Sin confirmación de la red para la campaña ${config.id}, transacción ${txHash}.`);
      throw new LockError(
        "not_confirmed",
        "No pudimos confirmar el bloqueo del aporte. Antes de volver a intentar, revisa en tu billetera si el monto ya salió.",
      );
    }

    const txUrl = explorerTxUrl(txHash);
    const updated = await updateCampaign(config.id, (latest) => {
      if (isLocked(latest)) {
        throw new LockError("already_locked", "El aporte de esta campaña ya está bloqueado.");
      }
      return withEvent(
        { ...latest, matchDonorAddress: donor },
        { kind: "match_locked", at: new Date().toISOString(), txUrl },
      );
    });
    return { txHash, txUrl, config: updated };
  } finally {
    locking.delete(config.id);
  }
}

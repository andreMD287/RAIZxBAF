import {
  BASE_FEE,
  FeeBumpTransaction,
  Horizon,
  Memo,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { stroopsToAmount, toStroops } from "../campaign/money";
import type { CampaignConfig } from "../campaign/types";
import { HORIZON_URL, NETWORK_PASSPHRASE, USDC, USDC_ISSUER } from "./network";

export type DonationErrorCode =
  | "invalid_address"
  | "invalid_amount"
  | "donor_not_allowed"
  | "unknown_destination"
  | "destination_closed"
  | "account_not_found"
  | "no_trustline"
  | "insufficient_balance"
  | "invalid_transaction";

/** Error con un mensaje que se le puede mostrar tal cual al donante. */
export class DonationError extends Error {
  constructor(
    readonly code: DonationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DonationError";
  }
}

/** Tiempo que tiene el donante para revisar y firmar en su wallet. */
const SIGNING_WINDOW_SECONDS = 300;

function parseAmount(amount: string): bigint {
  let stroops: bigint;
  try {
    stroops = toStroops(amount);
  } catch {
    throw new DonationError("invalid_amount", "Escribe un monto válido, por ejemplo 10 o 2.5.");
  }
  if (stroops <= BigInt(0)) {
    throw new DonationError("invalid_amount", "El monto debe ser mayor que cero.");
  }
  return stroops;
}

/**
 * A dónde va una donación: siempre a la cuenta de la fundación, y el memo
 * dice para qué es (una campaña, una necesidad o donde más se necesite).
 */
export interface DonationTarget {
  foundationAddress: string;
  memo: string;
  /** Billeteras que no pueden donar a este destino. */
  excludedDonors: string[];
}

/** El destino de las donaciones que cuentan para la meta de una campaña. */
export function campaignTarget(config: CampaignConfig): DonationTarget {
  return {
    foundationAddress: config.foundationAddress,
    memo: config.id,
    excludedDonors: [config.foundationAddress, config.matchDonorAddress],
  };
}

function assertDonorAllowed(donor: string, target: DonationTarget): void {
  if (!StrKey.isValidEd25519PublicKey(donor)) {
    throw new DonationError("invalid_address", "La dirección de la wallet no es válida.");
  }
  if (donor === target.foundationAddress) {
    throw new DonationError(
      "donor_not_allowed",
      "Esta es la wallet de la fundación: no puede donarse a sí misma.",
    );
  }
  if (target.excludedDonors.includes(donor)) {
    throw new DonationError(
      "donor_not_allowed",
      "Esta wallet es del donante de la contrapartida y no cuenta para la meta.",
    );
  }
}

/**
 * Arma la donación sin firmar: un pago de USDC a la fundación con el memo
 * de su destino. La wallet del donante solo tiene que revisarla y firmarla.
 */
export async function buildDonationTx(
  donor: string,
  amount: string,
  target: DonationTarget,
  horizonUrl: string = HORIZON_URL,
): Promise<string> {
  assertDonorAllowed(donor, target);
  const stroops = parseAmount(amount);

  const server = new Horizon.Server(horizonUrl);
  let account: Horizon.AccountResponse;
  try {
    account = await server.loadAccount(donor);
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 404) {
      throw new DonationError(
        "account_not_found",
        "Esta wallet todavía no existe en la red de pruebas. Actívala con fondos de prueba primero.",
      );
    }
    throw error;
  }

  const usdc = account.balances.find(
    (b) => "asset_code" in b && b.asset_code === USDC.code && b.asset_issuer === USDC_ISSUER,
  );
  if (!usdc) {
    throw new DonationError(
      "no_trustline",
      "Tu wallet aún no puede recibir ni enviar USDC. Agrega USDC en tu wallet y vuelve a intentar.",
    );
  }
  if (toStroops(usdc.balance) < stroops) {
    throw new DonationError(
      "insufficient_balance",
      `Tu wallet tiene ${Number(usdc.balance)} USDC, menos de lo que quieres donar.`,
    );
  }

  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.payment({
        destination: target.foundationAddress,
        asset: USDC,
        amount: stroopsToAmount(stroops),
      }),
    )
    .addMemo(Memo.text(target.memo))
    .setTimeout(SIGNING_WINDOW_SECONDS)
    .build()
    .toXDR();
}

/** El memo de texto llega como texto o como bytes según cómo se haya creado la transacción. */
function memoText(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value instanceof Uint8Array) return Buffer.from(value).toString("utf8");
  return null;
}

export interface ValidatedDonation {
  donor: string;
  /** En stroops. */
  amount: bigint;
}

/**
 * El memo de texto de una transacción firmada, para saber a qué destino va
 * cuando quien la envía no lo dice. Null si no se puede leer o no lleva memo.
 */
export function donationMemoOf(signedXdr: string): string | null {
  try {
    const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
    if (tx instanceof FeeBumpTransaction || tx.memo.type !== "text") return null;
    return memoText(tx.memo.value);
  } catch {
    return null;
  }
}

/**
 * Antes de enviar a la red lo que firmó la wallet, se comprueba que sea
 * exactamente una donación a ese destino: el servidor no reenvía nada más.
 */
export function validateSignedDonation(
  signedXdr: string,
  target: DonationTarget,
): ValidatedDonation {
  const invalid = (reason: string) =>
    new DonationError("invalid_transaction", `La transacción no es una donación válida: ${reason}.`);

  let tx: ReturnType<typeof TransactionBuilder.fromXDR>;
  try {
    tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  } catch {
    throw invalid("no se pudo leer");
  }
  if (tx instanceof FeeBumpTransaction) throw invalid("tipo no admitido");
  if (tx.signatures.length === 0) throw invalid("no está firmada");
  if (tx.operations.length !== 1) throw invalid("debe tener una sola operación");

  const [operation] = tx.operations;
  if (operation.type !== "payment") throw invalid("no es un pago");
  if (operation.destination !== target.foundationAddress) {
    throw invalid("el destino no es la fundación");
  }
  if (operation.asset.getCode() !== USDC.code || operation.asset.getIssuer() !== USDC_ISSUER) {
    throw invalid("no es USDC");
  }
  if (tx.memo.type !== "text" || memoText(tx.memo.value) !== target.memo) {
    throw invalid("no lleva el memo de su destino");
  }

  const donor = operation.source ?? tx.source;
  assertDonorAllowed(donor, target);
  return { donor, amount: parseAmount(operation.amount) };
}

/** Envía a la red una donación ya firmada y devuelve el hash de la transacción. */
export async function submitDonation(
  signedXdr: string,
  horizonUrl: string = HORIZON_URL,
): Promise<string> {
  const server = new Horizon.Server(horizonUrl);
  const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const result = await server.submitTransaction(tx);
  return result.hash;
}

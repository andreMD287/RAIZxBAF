import { HORIZON_URL, USDC_ISSUER } from "./network";

/**
 * Qué tan lista está una billetera para donar. Se le dice a la persona antes
 * de que oprima «Donar», no después de que la red rechace el envío.
 */
export type WalletStatus =
  /** Tiene USDC activado; `usdc` es el saldo disponible. */
  | { state: "ready"; usdc: number }
  /** La cuenta todavía no existe en la red: nunca ha recibido saldo. */
  | { state: "no_account" }
  /** La cuenta existe, pero no tiene activada la moneda USDC. */
  | { state: "no_usdc" };

interface AccountBalances {
  balances?: { asset_code?: string; asset_issuer?: string; balance: string }[];
}

/** Lee el estado de la respuesta de la red para una cuenta. */
export function walletStatusFrom(httpStatus: number, account: AccountBalances | null): WalletStatus {
  if (httpStatus === 404 || !account) return { state: "no_account" };
  const usdc = (account.balances ?? []).find(
    (balance) => balance.asset_code === "USDC" && balance.asset_issuer === USDC_ISSUER,
  );
  if (!usdc) return { state: "no_usdc" };
  return { state: "ready", usdc: Number(usdc.balance) };
}

export async function fetchWalletStatus(
  address: string,
  horizonUrl: string = HORIZON_URL,
): Promise<WalletStatus> {
  const response = await fetch(`${horizonUrl}/accounts/${address}`, { cache: "no-store" });
  if (response.status === 404) return walletStatusFrom(404, null);
  if (!response.ok) throw new Error(`La red respondió ${response.status} al leer la billetera`);
  return walletStatusFrom(response.status, (await response.json()) as AccountBalances);
}

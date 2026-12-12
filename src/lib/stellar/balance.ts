import { toStroops } from "../campaign/money";
import { HORIZON_URL, USDC_ISSUER } from "./network";

interface HorizonAccount {
  balances: { asset_code?: string; asset_issuer?: string; balance: string }[];
}

/** USDC que una cuenta tiene disponible en este momento, en stroops. */
export async function fetchUsdcBalance(
  address: string,
  horizonUrl: string = HORIZON_URL,
): Promise<bigint> {
  const response = await fetch(`${horizonUrl}/accounts/${address}`, { cache: "no-store" });
  // Una cuenta que todavía no existe en la red no tiene saldo.
  if (response.status === 404) return BigInt(0);
  if (!response.ok) {
    throw new Error(`Horizon respondió ${response.status} al leer el saldo`);
  }
  const account = (await response.json()) as HorizonAccount;
  const usdc = account.balances.find(
    (balance) => balance.asset_code === "USDC" && balance.asset_issuer === USDC_ISSUER,
  );
  return usdc ? toStroops(usdc.balance) : BigInt(0);
}

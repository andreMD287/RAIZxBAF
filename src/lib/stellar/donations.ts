import { toStroops } from "../campaign/money";
import { HORIZON_URL, USDC_ISSUER } from "./network";

/** Campos que usamos de un pago devuelto por Horizon con `join=transactions`. */
export interface HorizonPayment {
  type: string;
  created_at: string;
  transaction_hash: string;
  transaction_successful: boolean;
  from?: string;
  to?: string;
  amount?: string;
  asset_type?: string;
  asset_code?: string;
  asset_issuer?: string;
  transaction?: { memo_type?: string; memo?: string };
  /** Movimientos de saldo cuando el pago lo hace un contrato y no una persona. */
  asset_balance_changes?: HorizonBalanceChange[];
}

export interface HorizonBalanceChange {
  type: string;
  from?: string;
  to?: string;
  amount?: string;
  asset_code?: string;
  asset_issuer?: string;
}

export interface OnChainDonation {
  donor: string;
  /** En stroops. */
  amount: bigint;
  at: string;
  txHash: string;
}

export interface DonationFilter {
  foundationAddress: string;
  /** Memo de texto que identifica la campaña. */
  memo: string;
  startsAt: Date;
  deadline: Date;
  /** Cuentas cuyos pagos no cuentan: la fundación y el donante de la contrapartida. */
  excludedDonors: string[];
}

const PAYMENT_TYPES = new Set([
  "payment",
  "path_payment_strict_receive",
  "path_payment_strict_send",
]);

/**
 * Deja solo los pagos que cuentan para la meta: USDC recibido por la fundación,
 * con el memo de la campaña, dentro del plazo y de un donante permitido.
 */
export function selectDonations(
  payments: HorizonPayment[],
  filter: DonationFilter,
): OnChainDonation[] {
  const excluded = new Set(filter.excludedDonors);
  const donations: OnChainDonation[] = [];

  for (const payment of payments) {
    if (!PAYMENT_TYPES.has(payment.type)) continue;
    if (!payment.transaction_successful) continue;
    if (payment.to !== filter.foundationAddress) continue;
    if (payment.asset_code !== "USDC") continue;
    if (payment.asset_issuer !== USDC_ISSUER) continue;
    if (payment.transaction?.memo_type !== "text") continue;
    if (payment.transaction.memo !== filter.memo) continue;
    if (!payment.from || excluded.has(payment.from)) continue;
    if (!payment.amount) continue;

    const at = new Date(payment.created_at).getTime();
    if (at < filter.startsAt.getTime()) continue;
    if (at > filter.deadline.getTime()) continue;

    donations.push({
      donor: payment.from,
      amount: toStroops(payment.amount),
      at: payment.created_at,
      txHash: payment.transaction_hash,
    });
  }

  return donations;
}

const PAGE_SIZE = 200;
const MAX_PAGES = 25;

interface HorizonPage {
  _links: { next: { href: string } };
  _embedded: { records: HorizonPayment[] };
}

/** Lee de la red todos los movimientos de una cuenta, del más antiguo al más reciente. */
export async function fetchPayments(
  address: string,
  horizonUrl: string = HORIZON_URL,
): Promise<HorizonPayment[]> {
  let url =
    `${horizonUrl}/accounts/${address}/payments` +
    `?join=transactions&order=asc&limit=${PAGE_SIZE}`;
  const payments: HorizonPayment[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await fetch(url, { cache: "no-store" });
    // Una cuenta que todavía no existe en la red no tiene movimientos.
    if (response.status === 404) return [];
    if (!response.ok) {
      throw new Error(`Horizon respondió ${response.status} al leer los pagos`);
    }
    const body = (await response.json()) as HorizonPage;
    const records = body._embedded.records;
    payments.push(...records);
    if (records.length < PAGE_SIZE) break;
    url = body._links.next.href;
  }

  return payments;
}

/** Lee de la red los pagos recibidos por la fundación y deja los que cuentan para la campaña. */
export async function fetchDonations(
  filter: DonationFilter,
  horizonUrl: string = HORIZON_URL,
): Promise<OnChainDonation[]> {
  return selectDonations(await fetchPayments(filter.foundationAddress, horizonUrl), filter);
}

/** Enlace público para que cualquiera repita la misma consulta. */
export function donationsSourceUrl(foundationAddress: string): string {
  return `${HORIZON_URL}/accounts/${foundationAddress}/payments?join=transactions`;
}

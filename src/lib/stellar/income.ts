import { toStroops } from "../campaign/money";
import { GENERAL_ID } from "../needs/types";
import type { HorizonPayment } from "./donations";
import { USDC_ISSUER } from "./network";

/**
 * Todo el USDC que ha entrado a la cuenta de la fundación, sea cual sea su
 * destino. Es la base del panel de la fundación y de la página de transparencia.
 */

/** De dónde viene un ingreso y para qué es. */
export type IncomeKind =
  | "campaign" // donación de una persona a una campaña
  | "match" // aporte de contrapartida entregado por el contrato
  | "need" // donación de una persona para una necesidad concreta
  | "general" // donación de una persona sin destino: la fundación decide en qué usarla
  | "other"; // USDC que llegó desde un contrato que no es de ninguna campaña

export interface Income {
  kind: IncomeKind;
  /** Billetera o contrato que envió el dinero. */
  from: string;
  /** En stroops. */
  amount: bigint;
  at: string;
  txHash: string;
  /** Identificador de la campaña a la que pertenece; null si no pertenece a ninguna. */
  campaignId: string | null;
  /** Identificador de la necesidad para la que es; null si no es para ninguna. */
  needId: string | null;
}

export interface IncomeSource {
  foundationAddress: string;
  campaigns: {
    /** También es el memo que llevan sus donaciones. */
    id: string;
    /** Contrato que retiene la contrapartida; null si todavía no existe. */
    escrowContractId: string | null;
  }[];
  /** Necesidades de la fundación; su identificador es el memo de sus donaciones. */
  needs?: { id: string }[];
}

const PERSON_PAYMENTS = new Set([
  "payment",
  "path_payment_strict_receive",
  "path_payment_strict_send",
]);

const isUsdc = (code?: string, issuer?: string) => code === "USDC" && issuer === USDC_ISSUER;

/** Clasifica cada pago en USDC recibido por la fundación. */
export function selectIncome(payments: HorizonPayment[], source: IncomeSource): Income[] {
  const campaignIds = new Set(source.campaigns.map((campaign) => campaign.id));
  // "GENERAL" está reservado: una necesidad nunca lo toma como identificador.
  const needIds = new Set(
    (source.needs ?? []).map((need) => need.id).filter((id) => id !== GENERAL_ID),
  );
  const byEscrow = new Map(
    source.campaigns
      .filter((campaign) => campaign.escrowContractId)
      .map((campaign) => [campaign.escrowContractId as string, campaign.id]),
  );
  const income: Income[] = [];

  for (const payment of payments) {
    if (!payment.transaction_successful) continue;
    const base = { at: payment.created_at, txHash: payment.transaction_hash };

    if (PERSON_PAYMENTS.has(payment.type)) {
      if (payment.to !== source.foundationAddress) continue;
      if (!isUsdc(payment.asset_code, payment.asset_issuer)) continue;
      if (!payment.from || !payment.amount) continue;
      const memo = payment.transaction?.memo_type === "text" ? payment.transaction.memo : undefined;
      const campaignId = memo && campaignIds.has(memo) ? memo : null;
      // Si un memo sirviera para las dos cosas, gana la campaña: su meta depende de él.
      const needId = !campaignId && memo && needIds.has(memo) ? memo : null;
      income.push({
        ...base,
        kind: campaignId ? "campaign" : needId ? "need" : "general",
        from: payment.from,
        amount: toStroops(payment.amount),
        campaignId,
        needId,
      });
      continue;
    }

    // Un contrato no hace un pago corriente: mueve saldo al ejecutarse.
    for (const change of payment.asset_balance_changes ?? []) {
      if (change.type !== "transfer") continue;
      if (change.to !== source.foundationAddress) continue;
      if (!isUsdc(change.asset_code, change.asset_issuer)) continue;
      if (!change.from || !change.amount) continue;
      const campaignId = byEscrow.get(change.from) ?? null;
      income.push({
        ...base,
        kind: campaignId ? "match" : "other",
        from: change.from,
        amount: toStroops(change.amount),
        campaignId,
        needId: null,
      });
    }
  }

  return income;
}

export interface IncomeSummary {
  /** Todo lo recibido, en stroops. */
  total: bigint;
  fromCampaigns: bigint;
  fromMatch: bigint;
  fromNeeds: bigint;
  fromGeneral: bigint;
  fromOther: bigint;
  /** Billeteras distintas que han donado; no cuenta los contratos. */
  donors: number;
  /** Cantidad de ingresos. */
  count: number;
}

export function summarizeIncome(income: Income[]): IncomeSummary {
  const sum = (kind: IncomeKind) =>
    income
      .filter((item) => item.kind === kind)
      .reduce((total, item) => total + item.amount, BigInt(0));
  const donors = new Set(
    income.filter((item) => item.kind !== "match" && item.from.startsWith("G")).map((item) => item.from),
  );
  const fromCampaigns = sum("campaign");
  const fromMatch = sum("match");
  const fromNeeds = sum("need");
  const fromGeneral = sum("general");
  const fromOther = sum("other");
  return {
    total: fromCampaigns + fromMatch + fromNeeds + fromGeneral + fromOther,
    fromCampaigns,
    fromMatch,
    fromNeeds,
    fromGeneral,
    fromOther,
    donors: donors.size,
    count: income.length,
  };
}

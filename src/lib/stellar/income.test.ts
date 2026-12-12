import assert from "node:assert/strict";
import { test } from "node:test";
import { toStroops } from "../campaign/money";
import type { HorizonPayment } from "./donations";
import { selectIncome, summarizeIncome, type IncomeSource } from "./income";
import { USDC_ISSUER } from "./network";

const FOUNDATION = "GFOUNDATION";
const ESCROW = "CESCROW";

const source: IncomeSource = {
  foundationAddress: FOUNDATION,
  campaigns: [{ id: "RAIZ-001", escrowContractId: ESCROW }],
  needs: [{ id: "ARRIENDO-LUGAR" }, { id: "COMIDA-ANIMALES" }],
};

function payment(overrides: Partial<HorizonPayment> = {}): HorizonPayment {
  return {
    type: "payment",
    created_at: "2026-12-12T15:00:00Z",
    transaction_hash: "abc",
    transaction_successful: true,
    from: "GDONOR",
    to: FOUNDATION,
    amount: "50.0000000",
    asset_type: "credit_alphanum4",
    asset_code: "USDC",
    asset_issuer: USDC_ISSUER,
    transaction: { memo_type: "text", memo: "RAIZ-001" },
    ...overrides,
  };
}

/** Así llega a la red una entrega hecha por un contrato. */
function contractTransfer(from: string, amount: string): HorizonPayment {
  return {
    type: "invoke_host_function",
    created_at: "2026-12-12T16:36:17Z",
    transaction_hash: "def",
    transaction_successful: true,
    asset_balance_changes: [
      { type: "transfer", from, to: "GFEES", amount: "0.6000000", asset_code: "USDC", asset_issuer: USDC_ISSUER },
      { type: "transfer", from, to: FOUNDATION, amount, asset_code: "USDC", asset_issuer: USDC_ISSUER },
    ],
  };
}

test("una donación con el memo de la campaña queda asociada a esa campaña", () => {
  const [income] = selectIncome([payment()], source);
  assert.equal(income.kind, "campaign");
  assert.equal(income.campaignId, "RAIZ-001");
  assert.equal(income.from, "GDONOR");
  assert.equal(income.amount, toStroops("50"));
});

test("un pago en USDC sin memo es una donación general", () => {
  const [income] = selectIncome([payment({ transaction: { memo_type: "none" } })], source);
  assert.equal(income.kind, "general");
  assert.equal(income.campaignId, null);
  assert.equal(income.needId, null);
});

test("un pago con el memo GENERAL o con un memo desconocido es una donación general", () => {
  const income = selectIncome(
    [
      payment({ transaction: { memo_type: "text", memo: "GENERAL" } }),
      payment({ transaction: { memo_type: "text", memo: "gracias por todo" } }),
    ],
    source,
  );
  assert.deepEqual(income.map((item) => item.kind), ["general", "general"]);
});

test("un pago con el memo de una necesidad queda asociado a esa necesidad", () => {
  const [income] = selectIncome(
    [payment({ transaction: { memo_type: "text", memo: "ARRIENDO-LUGAR" } })],
    source,
  );
  assert.equal(income.kind, "need");
  assert.equal(income.needId, "ARRIENDO-LUGAR");
  assert.equal(income.campaignId, null);
});

test("sin necesidades registradas, su memo cuenta como donación general", () => {
  const [income] = selectIncome(
    [payment({ transaction: { memo_type: "text", memo: "ARRIENDO-LUGAR" } })],
    { foundationAddress: FOUNDATION, campaigns: [] },
  );
  assert.equal(income.kind, "general");
});

test("la entrega del contrato de la campaña se registra como contrapartida", () => {
  const [income, ...rest] = selectIncome([contractTransfer(ESCROW, "199.4000000")], source);
  assert.equal(rest.length, 0);
  assert.equal(income.kind, "match");
  assert.equal(income.campaignId, "RAIZ-001");
  assert.equal(income.amount, toStroops("199.4"));
});

test("lo que entrega un contrato desconocido no se atribuye a ninguna campaña", () => {
  const [income] = selectIncome([contractTransfer("COTRO", "0.9970000")], source);
  assert.equal(income.kind, "other");
  assert.equal(income.campaignId, null);
});

test("no son ingresos los pagos fallidos, a otra cuenta o en otro token", () => {
  const payments = [
    payment({ transaction_successful: false }),
    payment({ to: "GOTRA" }),
    payment({ asset_issuer: "GIMPOSTOR" }),
    payment({ asset_code: undefined, asset_type: "native" }),
    { ...payment(), type: "create_account" },
  ];
  assert.deepEqual(selectIncome(payments, source), []);
});

test("el resumen separa cada destino y cuenta donantes distintos", () => {
  const income = selectIncome(
    [
      payment({ from: "GUNO", amount: "25.0000000" }),
      payment({ from: "GUNO", amount: "15.0000000", transaction_hash: "b" }),
      payment({ from: "GDOS", amount: "10.0000000", transaction: { memo_type: "none" } }),
      payment({
        from: "GTRES",
        amount: "7.5000000",
        transaction: { memo_type: "text", memo: "COMIDA-ANIMALES" },
      }),
      contractTransfer(ESCROW, "199.4000000"),
      contractTransfer("COTRO", "0.9970000"),
    ],
    source,
  );
  const summary = summarizeIncome(income);
  assert.equal(summary.fromCampaigns, toStroops("40"));
  assert.equal(summary.fromGeneral, toStroops("10"));
  assert.equal(summary.fromNeeds, toStroops("7.5"));
  assert.equal(summary.fromMatch, toStroops("199.4"));
  assert.equal(summary.fromOther, toStroops("0.997"));
  assert.equal(summary.total, toStroops("257.897"));
  assert.equal(summary.donors, 3);
  assert.equal(summary.count, 6);
});

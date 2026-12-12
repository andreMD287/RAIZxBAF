import assert from "node:assert/strict";
import { test } from "node:test";
import { stroopsToAmount, sumStroops, toStroops } from "../campaign/money";
import { selectDonations, type DonationFilter, type HorizonPayment } from "./donations";
import { USDC_ISSUER } from "./network";

const FOUNDATION = "GFOUNDATION";
const MATCH_DONOR = "GMATCHDONOR";

const filter: DonationFilter = {
  foundationAddress: FOUNDATION,
  memo: "RAIZ-001",
  startsAt: new Date("2026-12-12T08:00:00-05:00"),
  deadline: new Date("2026-12-13T23:59:00-05:00"),
  excludedDonors: [FOUNDATION, MATCH_DONOR],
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

test("cuenta un pago de USDC a la fundación con el memo de la campaña", () => {
  const [donation] = selectDonations([payment()], filter);
  assert.equal(donation.donor, "GDONOR");
  assert.equal(donation.amount, toStroops("50"));
  assert.equal(donation.txHash, "abc");
});

test("no cuenta pagos con otro memo, sin memo o de otra campaña", () => {
  const payments = [
    payment({ transaction: { memo_type: "text", memo: "OTRA" } }),
    payment({ transaction: { memo_type: "none" } }),
    payment({ transaction: { memo_type: "id", memo: "RAIZ-001" } }),
  ];
  assert.deepEqual(selectDonations(payments, filter), []);
});

test("no cuenta un token con el mismo nombre pero de otro emisor", () => {
  const fake = payment({ asset_issuer: "GIMPOSTOR" });
  assert.deepEqual(selectDonations([fake], filter), []);
});

test("la fundación y el donante de la contrapartida no pueden inflar la meta", () => {
  const payments = [payment({ from: MATCH_DONOR }), payment({ from: FOUNDATION })];
  assert.deepEqual(selectDonations(payments, filter), []);
});

test("no cuenta pagos fuera del plazo ni pagos que salen de la fundación", () => {
  const payments = [
    payment({ created_at: "2026-12-12T12:00:00Z" }),
    payment({ created_at: "2026-12-14T06:00:00Z" }),
    payment({ from: FOUNDATION, to: "GDONOR" }),
    payment({ transaction_successful: false }),
    payment({ type: "create_account" }),
  ];
  assert.deepEqual(selectDonations(payments, filter), []);
});

test("los montos se suman sin perder decimales", () => {
  const payments = [
    payment({ amount: "0.1000000" }),
    payment({ amount: "0.2000000" }),
    payment({ amount: "199.7000000", type: "path_payment_strict_receive" }),
  ];
  const total = sumStroops(selectDonations(payments, filter).map((d) => d.amount));
  assert.equal(total, toStroops("200"));
  assert.equal(stroopsToAmount(total), "200.0000000");
});

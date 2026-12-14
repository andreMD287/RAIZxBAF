import assert from "node:assert/strict";
import { test } from "node:test";
import { publicIncomeView } from "./public";
import type { IncomeItem, IncomeView } from "./types";

const item = (overrides: Partial<IncomeItem>): IncomeItem => ({
  kind: "general",
  from: "GDONANTE",
  fromShort: "GDON…ANTE",
  amount: 10,
  at: "2026-12-10T15:00:00Z",
  txHash: "abc",
  txUrl: "https://example.org/tx/abc",
  campaignId: null,
  campaignTitle: null,
  needId: null,
  needTitle: null,
  ...overrides,
});

const view: IncomeView = {
  asset: "USDC",
  foundationName: "Fundación de prueba",
  foundationUrl: "https://example.org/account",
  balance: 75,
  summary: { total: 75, fromCampaigns: 40, fromMatch: 0, fromNeeds: 20.1, fromGeneral: 14.9, fromOther: 0, donors: 3, count: 3 },
  items: [
    item({ kind: "need", needId: "ARRIENDO-LUGAR", needTitle: "Arriendo del lugar", amount: 20.1 }),
    item({ kind: "general", amount: 14.9 }),
    item({ kind: "campaign", campaignId: "RAIZ-001", campaignTitle: "Brillo Compartido", amount: 40 }),
  ],
};

test("una donación marcada para una necesidad se publica como general y sin su nombre", () => {
  const [first] = publicIncomeView(view).items;
  assert.equal(first.kind, "general");
  assert.equal(first.needId, null);
  assert.equal(first.needTitle, null);
  assert.equal(first.amount, 20.1);
});

test("el resumen público suma las necesidades a donde más se necesite", () => {
  const { summary } = publicIncomeView(view);
  assert.equal(summary.fromNeeds, 0);
  assert.equal(summary.fromGeneral, 35);
  assert.equal(summary.total, 75);
});

test("las campañas y el resto de los datos no cambian", () => {
  const result = publicIncomeView(view);
  assert.deepEqual(result.items[2], view.items[2]);
  assert.equal(result.balance, 75);
  assert.equal(JSON.stringify(result).includes("Arriendo"), false);
});

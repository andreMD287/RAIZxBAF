import assert from "node:assert/strict";
import { test } from "node:test";
import { toStroops } from "../campaign/money";
import type { CampaignConfig } from "../campaign/types";
import type { Income } from "../stellar/income";
import { buildIncomeView } from "./build";

const campaign = { id: "RAIZ-001", title: "Brillo Compartido" } as CampaignConfig;
const foundation = { name: "Fundación de prueba", address: "GFOUNDATION" };

const income: Income[] = [
  {
    kind: "campaign",
    from: "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW",
    amount: toStroops("25"),
    at: "2026-12-12T15:36:22Z",
    txHash: "aaa",
    campaignId: "RAIZ-001",
    needId: null,
  },
  {
    kind: "match",
    from: "CESCROW",
    amount: toStroops("199.4"),
    at: "2026-12-13T10:00:00Z",
    txHash: "bbb",
    campaignId: "RAIZ-001",
    needId: null,
  },
  {
    kind: "other",
    from: "GOTRO",
    amount: toStroops("5.5"),
    at: "2026-12-12T18:00:00Z",
    txHash: "ccc",
    campaignId: null,
    needId: null,
  },
];

const needs = [{ id: "ARRIENDO-LUGAR", title: "Arriendo del lugar" }];
const needIncome: Income[] = [
  {
    kind: "need",
    from: "GDONANTE",
    amount: toStroops("3"),
    at: "2026-12-12T19:00:00Z",
    txHash: "ddd",
    campaignId: null,
    needId: "ARRIENDO-LUGAR",
  },
  {
    kind: "general",
    from: "GDONANTE",
    amount: toStroops("2"),
    at: "2026-12-12T19:05:00Z",
    txHash: "eee",
    campaignId: null,
    needId: null,
  },
];

test("los ingresos se muestran del más reciente al más antiguo", () => {
  const view = buildIncomeView([campaign], foundation, income, toStroops("229.9"));
  assert.deepEqual(
    view.items.map((item) => item.txHash),
    ["bbb", "ccc", "aaa"],
  );
});

test("cada ingreso lleva el nombre de su campaña y el enlace a su transacción", () => {
  const view = buildIncomeView([campaign], foundation, income, toStroops("229.9"));
  const donation = view.items.find((item) => item.txHash === "aaa");
  assert.equal(donation?.campaignTitle, "Brillo Compartido");
  assert.match(donation?.txUrl ?? "", /\/tx\/aaa$/);
  assert.notEqual(donation?.fromShort, donation?.from);
  const other = view.items.find((item) => item.txHash === "ccc");
  assert.equal(other?.campaignTitle, null);
});

test("el resumen y el saldo llegan como números listos para mostrar", () => {
  const view = buildIncomeView([campaign], foundation, income, toStroops("229.9"));
  assert.equal(view.balance, 229.9);
  assert.equal(view.summary.total, 229.9);
  assert.equal(view.summary.fromCampaigns, 25);
  assert.equal(view.summary.fromMatch, 199.4);
  assert.equal(view.summary.fromOther, 5.5);
  assert.equal(view.summary.donors, 2);
});

test("una donación para una necesidad lleva su nombre; una general no lleva destino", () => {
  const view = buildIncomeView([campaign], foundation, needIncome, toStroops("5"), needs);
  const forNeed = view.items.find((item) => item.txHash === "ddd");
  assert.equal(forNeed?.needId, "ARRIENDO-LUGAR");
  assert.equal(forNeed?.needTitle, "Arriendo del lugar");
  assert.equal(forNeed?.campaignTitle, null);
  const general = view.items.find((item) => item.txHash === "eee");
  assert.equal(general?.needTitle, null);
  assert.equal(view.summary.fromNeeds, 3);
  assert.equal(view.summary.fromGeneral, 2);
  assert.equal(view.summary.total, 5);
});

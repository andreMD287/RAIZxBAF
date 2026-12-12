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
  },
  {
    kind: "match",
    from: "CESCROW",
    amount: toStroops("199.4"),
    at: "2026-12-13T10:00:00Z",
    txHash: "bbb",
    campaignId: "RAIZ-001",
  },
  {
    kind: "other",
    from: "GOTRO",
    amount: toStroops("5.5"),
    at: "2026-12-12T18:00:00Z",
    txHash: "ccc",
    campaignId: null,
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

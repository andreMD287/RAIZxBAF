import assert from "node:assert/strict";
import { test } from "node:test";
import { toStroops } from "../campaign/money";
import type { Income } from "../stellar/income";
import { buildGeneralFund, buildNeedViews } from "./build";
import { GENERAL_ID, type Need } from "./types";

const now = new Date("2026-12-12T12:00:00-05:00");

const need = (id: string, overrides: Partial<Need> = {}): Need => ({
  id,
  title: `Necesidad ${id}`,
  description: "Para qué sirve.",
  monthlyGoal: null,
  active: true,
  createdAt: "2026-11-01T17:00:00.000Z",
  ...overrides,
});

const income = (overrides: Partial<Income>): Income => ({
  kind: "need",
  from: "GDONANTE",
  amount: toStroops("10"),
  at: "2026-12-10T15:00:00Z",
  txHash: "abc",
  campaignId: null,
  needId: null,
  ...overrides,
});

test("las donaciones generales van primero, aunque no haya necesidades ni donaciones", () => {
  const [general, ...rest] = buildNeedViews([], [], now);
  assert.equal(general.id, GENERAL_ID);
  assert.equal(general.active, true);
  assert.equal(general.raisedTotal, 0);
  assert.equal(general.donations, 0);
  assert.equal(rest.length, 0);
});

test("las necesidades salen en el orden en que se crearon, con su meta como número", () => {
  const views = buildNeedViews(
    [need("ARRIENDO", { monthlyGoal: "350.5" }), need("COMIDA")],
    [],
    now,
  );
  assert.deepEqual(views.map((view) => view.id), [GENERAL_ID, "ARRIENDO", "COMIDA"]);
  assert.equal(views[1].monthlyGoal, 350.5);
  assert.equal(views[2].monthlyGoal, null);
});

test("cada donación suma solo en su necesidad", () => {
  const views = buildNeedViews(
    [need("ARRIENDO"), need("COMIDA")],
    [
      income({ needId: "ARRIENDO", amount: toStroops("3") }),
      income({ needId: "ARRIENDO", amount: toStroops("4.5") }),
      income({ needId: "COMIDA", amount: toStroops("1") }),
      income({ kind: "general", amount: toStroops("2") }),
      income({ kind: "campaign", campaignId: "RAIZ-001", amount: toStroops("25") }),
      income({ kind: "match", campaignId: "RAIZ-001", amount: toStroops("199.4") }),
    ],
    now,
  );
  const [general, rent, food] = views;
  assert.equal(general.raisedTotal, 2);
  assert.equal(general.donations, 1);
  assert.equal(rent.raisedTotal, 7.5);
  assert.equal(rent.donations, 2);
  assert.equal(food.raisedTotal, 1);
});

test("lo del mes cuenta desde el primer día del mes en hora de Colombia", () => {
  const [, rent] = buildNeedViews(
    [need("ARRIENDO")],
    [
      income({ needId: "ARRIENDO", amount: toStroops("10"), at: "2026-11-28T15:00:00Z" }),
      // 30 de noviembre a las 11 p. m. en Bogotá: todavía es noviembre.
      income({ needId: "ARRIENDO", amount: toStroops("5"), at: "2026-12-01T04:00:00Z" }),
      income({ needId: "ARRIENDO", amount: toStroops("3"), at: "2026-12-01T05:00:00Z" }),
      income({ needId: "ARRIENDO", amount: toStroops("2"), at: "2026-12-12T15:00:00Z" }),
    ],
    now,
  );
  assert.equal(rent.raisedTotal, 20);
  assert.equal(rent.raisedThisMonth, 5);
});

test("una necesidad en pausa sigue mostrando lo que recibió", () => {
  const [, paused] = buildNeedViews(
    [need("ARRIENDO", { active: false })],
    [income({ needId: "ARRIENDO", amount: toStroops("8") })],
    now,
  );
  assert.equal(paused.active, false);
  assert.equal(paused.raisedTotal, 8);
});

test("el fondo general suma las donaciones sin destino y las marcadas para una necesidad", () => {
  const fund = buildGeneralFund(
    [
      income({ kind: "general", amount: toStroops("15") }),
      income({ kind: "need", needId: "ARRIENDO-LUGAR", amount: toStroops("20") }),
      income({ kind: "campaign", campaignId: "RAIZ-001", amount: toStroops("40") }),
      income({ kind: "match", campaignId: "RAIZ-001", amount: toStroops("200") }),
    ],
    now,
  );
  assert.equal(fund.raisedTotal, 35);
  assert.equal(fund.raisedThisMonth, 35);
  assert.equal(fund.donations, 2);
});

test("el fondo general separa lo del mes en curso de lo anterior", () => {
  const fund = buildGeneralFund(
    [
      income({ kind: "general", amount: toStroops("15") }),
      income({ kind: "general", amount: toStroops("30"), at: "2026-11-20T15:00:00Z" }),
    ],
    now,
  );
  assert.equal(fund.raisedTotal, 45);
  assert.equal(fund.raisedThisMonth, 15);
});

test("sin donaciones, el fondo general queda en cero", () => {
  assert.deepEqual(buildGeneralFund([], now), { raisedTotal: 0, raisedThisMonth: 0, donations: 0 });
});

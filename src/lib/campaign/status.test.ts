import assert from "node:assert/strict";
import { test } from "node:test";
import { toStroops } from "./money";
import {
  decideAction,
  deriveStatus,
  EMPTY_ESCROW,
  escrowStateFromEvents,
  type EscrowState,
} from "./status";

const deadline = new Date("2026-12-13T23:59:00-05:00");
const before = new Date("2026-12-12T12:00:00-05:00");
const after = new Date("2026-12-14T08:00:00-05:00");
const goal = toStroops("200");
const funded: EscrowState = { ...EMPTY_ESCROW, funded: true };

test("la campaña sigue abierta mientras falte para la meta y no venza el plazo", () => {
  const status = deriveStatus({
    raised: toStroops("199.9999999"),
    goal,
    deadline,
    now: before,
    escrow: funded,
  });
  assert.equal(status, "open");
  assert.equal(decideAction(status, funded), "wait");
});

test("llegar exactamente a la meta la cumple", () => {
  const status = deriveStatus({ raised: goal, goal, deadline, now: before, escrow: funded });
  assert.equal(status, "goal_met");
  assert.equal(decideAction(status, funded), "release");
});

test("una meta cumplida a tiempo sigue cumplida aunque se verifique después del plazo", () => {
  const status = deriveStatus({
    raised: toStroops("250"),
    goal,
    deadline,
    now: after,
    escrow: funded,
  });
  assert.equal(status, "goal_met");
});

test("si vence el plazo sin cumplir la meta, la contrapartida se devuelve", () => {
  const status = deriveStatus({
    raised: toStroops("120"),
    goal,
    deadline,
    now: after,
    escrow: funded,
  });
  assert.equal(status, "expired");
  assert.equal(decideAction(status, funded), "refund");
});

test("una contrapartida ya liberada o devuelta no se vuelve a mover", () => {
  const released: EscrowState = { ...funded, released: true };
  const refunded: EscrowState = { ...funded, refunded: true };
  const base = { raised: goal, goal, deadline, now: after };

  assert.equal(deriveStatus({ ...base, escrow: released }), "released");
  assert.equal(decideAction("released", released), "wait");
  assert.equal(deriveStatus({ ...base, escrow: refunded }), "refunded");
  assert.equal(decideAction("refunded", refunded), "wait");
});

test("sin contrapartida bloqueada el verificador no hace nada", () => {
  assert.equal(decideAction("goal_met", EMPTY_ESCROW), "wait");
  assert.equal(decideAction("expired", EMPTY_ESCROW), "wait");
});

test("el estado de la contrapartida se reconstruye desde los eventos", () => {
  const at = "2026-12-12T10:00:00Z";
  const state = escrowStateFromEvents([
    { kind: "match_locked", at, txUrl: "" },
    { kind: "donation", at, txUrl: "" },
    { kind: "match_released", at, txUrl: "" },
  ]);
  assert.deepEqual(state, { funded: true, released: true, refunded: false });
});

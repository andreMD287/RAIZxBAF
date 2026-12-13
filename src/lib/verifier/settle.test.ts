import assert from "node:assert/strict";
import { test } from "node:test";
import { canAttempt, dueForSettlement, SETTLE_RETRY_MS } from "./settle";

const NOW = new Date("2026-12-14T00:10:00-05:00");

test("una campaña con la meta cumplida y el aporte adentro está lista para entregar", () => {
  assert.deepEqual(dueForSettlement([{ id: "A", status: "goal_met", matchLocked: true }]), ["A"]);
});

test("una campaña vencida con el aporte adentro está lista para devolver", () => {
  assert.deepEqual(dueForSettlement([{ id: "A", status: "expired", matchLocked: true }]), ["A"]);
});

test("una campaña abierta, entregada o devuelta no tiene nada pendiente", () => {
  const list = [
    { id: "A", status: "open" as const, matchLocked: true },
    { id: "B", status: "released" as const, matchLocked: true },
    { id: "C", status: "refunded" as const, matchLocked: true },
  ];
  assert.deepEqual(dueForSettlement(list), []);
});

test("sin aporte adentro no hay nada que mover aunque el plazo venza", () => {
  assert.deepEqual(dueForSettlement([{ id: "A", status: "expired", matchLocked: false }]), []);
});

test("el primer intento siempre se puede hacer", () => {
  assert.equal(canAttempt(undefined, NOW), true);
});

test("no se repite un intento que pudo no haber terminado", () => {
  const recent = new Date(NOW.getTime() - SETTLE_RETRY_MS + 1000).toISOString();
  assert.equal(canAttempt(recent, NOW), false);
});

test("pasado el tiempo de espera se vuelve a intentar", () => {
  const old = new Date(NOW.getTime() - SETTLE_RETRY_MS).toISOString();
  assert.equal(canAttempt(old, NOW), true);
});

test("una fecha ilegible no bloquea para siempre", () => {
  assert.equal(canAttempt("ayer", NOW), true);
});

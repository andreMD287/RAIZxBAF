import assert from "node:assert/strict";
import { test } from "node:test";
import { netOfEscrowFee } from "../trustless/fee";
import { matchStateOf, MAX_SEGMENTS, progressOf, segmentsOf, totalIfGoalMet } from "./meter";
import type { Donation } from "./types";

const donation = (amount: number, at: string): Donation => ({
  donor: "GABC…WXYZ",
  amount,
  at,
  txUrl: `https://stellar.expert/explorer/testnet/tx/${at}`,
});

test("una campaña abierta sin contrato tiene el aporte por bloquear", () => {
  assert.equal(matchStateOf({ status: "open", escrowUrl: "" }), "pending");
});

test("una campaña abierta con contrato tiene el aporte bloqueado", () => {
  const escrowUrl = "https://stellar.expert/explorer/testnet/contract/CABC";
  assert.equal(matchStateOf({ status: "open", escrowUrl }), "locked");
});

test("cada estado de cierre de la campaña tiene su estado del aporte", () => {
  const escrowUrl = "https://stellar.expert/explorer/testnet/contract/CABC";
  assert.equal(matchStateOf({ status: "goal_met", escrowUrl }), "releasing");
  assert.equal(matchStateOf({ status: "released", escrowUrl }), "released");
  assert.equal(matchStateOf({ status: "expired", escrowUrl }), "expired");
  assert.equal(matchStateOf({ status: "refunded", escrowUrl }), "refunded");
});

test("sin donaciones no hay tramos", () => {
  assert.deepEqual(segmentsOf({ donations: [], raisedAmount: 0 }), []);
});

test("hay un tramo por donación, de la más antigua a la más reciente", () => {
  const donations = [
    donation(15, "2026-12-12T11:03:00-05:00"),
    donation(25, "2026-12-12T10:36:00-05:00"),
  ];
  const segments = segmentsOf({ donations, raisedAmount: 40 });
  assert.deepEqual(
    segments.map((segment) => segment.amount),
    [25, 15],
  );
});

test("si la lista no explica todo lo recaudado se dibuja un solo tramo con el total", () => {
  const donations = [donation(15, "2026-12-12T11:03:00-05:00")];
  assert.deepEqual(segmentsOf({ donations, raisedAmount: 40 }), [{ key: "total", amount: 40 }]);
});

test("con demasiadas donaciones se dibuja un solo tramo con el total", () => {
  const donations = Array.from({ length: MAX_SEGMENTS + 1 }, (_, index) =>
    donation(1, new Date(Date.UTC(2026, 11, 12, 15, index)).toISOString()),
  );
  const segments = segmentsOf({ donations, raisedAmount: MAX_SEGMENTS + 1 });
  assert.deepEqual(segments, [{ key: "total", amount: MAX_SEGMENTS + 1 }]);
});

test("el avance es proporcional a la meta y no pasa de 100", () => {
  assert.equal(progressOf({ goalAmount: 200, raisedAmount: 40 }), 20);
  assert.equal(progressOf({ goalAmount: 200, raisedAmount: 250 }), 100);
  assert.equal(progressOf({ goalAmount: 0, raisedAmount: 10 }), 0);
});

test("al aporte se le descuenta la comisión del contrato; a las donaciones no", () => {
  assert.equal(netOfEscrowFee(200), 199.4);
  assert.equal(netOfEscrowFee(1), 1);
  assert.equal(totalIfGoalMet({ goalAmount: 200, matchAmount: 200 }), 399.4);
  assert.equal(totalIfGoalMet({ goalAmount: 200, matchAmount: 0 }), 200);
});

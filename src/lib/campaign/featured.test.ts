import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptsDonations, highlightedCampaign } from "./featured";
import type { Campaign } from "./types";

const campaign = (id: string, patch: Partial<Campaign>): Campaign => ({
  id,
  title: id,
  foundationName: "Fundación",
  program: "",
  asset: "USDC",
  goalAmount: 200,
  raisedAmount: 0,
  matchAmount: 200,
  matchDonorName: "Un aliado",
  deadline: "2026-12-20T23:59:00-05:00",
  status: "open",
  matchLocked: true,
  escrowUrl: "",
  donations: [],
  events: [],
  ...patch,
});

const NOW = new Date("2026-12-14T08:00:00-05:00");

test("se destaca la primera campaña abierta con su aporte bloqueado", () => {
  const list = [
    campaign("A", { matchLocked: false }),
    campaign("B", {}),
    campaign("C", {}),
  ];
  assert.equal(highlightedCampaign(list, NOW)?.id, "B");
});

test("una campaña vencida o devuelta no se destaca", () => {
  const list = [campaign("A", { status: "expired" }), campaign("B", { status: "refunded" })];
  assert.equal(highlightedCampaign(list, NOW), null);
});

test("una campaña vencida no le quita el lugar a una abierta", () => {
  const list = [campaign("A", { status: "expired" }), campaign("B", {})];
  assert.equal(highlightedCampaign(list, NOW)?.id, "B");
});

test("una campaña recién cumplida se celebra unos días y luego deja el lugar", () => {
  const released = (at: string) =>
    campaign("A", { status: "released", events: [{ kind: "match_released", at, txUrl: "" }] });
  assert.equal(highlightedCampaign([released("2026-12-10T10:00:00-05:00")], NOW)?.id, "A");
  assert.equal(highlightedCampaign([released("2026-11-01T10:00:00-05:00")], NOW), null);
});

test("sin campañas no hay destacada", () => {
  assert.equal(highlightedCampaign([], NOW), null);
});

test("solo recibe donaciones para su meta la campaña abierta con el aporte puesto", () => {
  assert.equal(acceptsDonations({ status: "open", matchLocked: true }), true);
  assert.equal(acceptsDonations({ status: "open", matchLocked: false }), false);
  assert.equal(acceptsDonations({ status: "expired", matchLocked: true }), false);
});

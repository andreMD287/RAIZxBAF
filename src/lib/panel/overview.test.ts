import assert from "node:assert/strict";
import { test } from "node:test";
import type { Campaign } from "../campaign/types";
import type { NeedView } from "../needs/types";
import { bogotaDay, campaignAnchor, dailyTotals, incomeMonths, monthOf, panelTodos, receivedSince } from "./overview";
import type { PanelCampaign } from "./types";

function item(campaign: Partial<Campaign>, nextAction: PanelCampaign["nextAction"] = "wait"): PanelCampaign {
  return {
    campaign: {
      id: "RAIZ-001",
      title: "Brillo Compartido",
      matchDonorName: "Un donante anónimo",
      status: "open",
      matchLocked: true,
      ...campaign,
    } as Campaign,
    nextAction,
  };
}

function need(id: string, active = true): NeedView {
  return { id, title: id, description: "", monthlyGoal: null, active, raisedTotal: 0, raisedThisMonth: 0, donations: 0 };
}

const needs = [need("GENERAL"), need("ARRIENDO-LUGAR")];

test("sin nada pendiente la lista queda vacía", () => {
  assert.deepEqual(panelTodos({ campaigns: [item({})], needs, canExecute: true }), []);
});

test("una meta cumplida pide la entrega del aporte", () => {
  const todos = panelTodos({ campaigns: [item({ status: "goal_met" }, "release")], needs, canExecute: true });
  assert.equal(todos.length, 1);
  assert.equal(todos[0].key, "entregar-RAIZ-001");
  assert.equal(todos[0].href, "/fundacion/campanas#campana-RAIZ-001");
});

test("los pendientes de una campaña llevan a su tarjeta y el botón dice lo que hace", () => {
  const todos = panelTodos({
    campaigns: [
      item({ id: "RAIZ-001", status: "goal_met" }, "release"),
      item({ id: "RAIZ-002", status: "expired" }, "refund"),
      item({ id: "RAIZ-003", matchLocked: false }),
    ],
    needs,
    canExecute: true,
  });
  assert.deepEqual(
    todos.map((todo) => todo.href),
    ["RAIZ-001", "RAIZ-002", "RAIZ-003"].map((id) => `/fundacion/campanas#${campaignAnchor(id)}`),
  );
  // Ninguno promete copiar, pedir ni devolver nada: solo llevan a la campaña.
  for (const todo of todos) assert.equal(todo.cta, "Ir a la campaña");
});

test("un plazo vencido pide devolver el aporte y avisa si faltan llaves", () => {
  const todos = panelTodos({ campaigns: [item({ status: "expired" }, "refund")], needs, canExecute: false });
  assert.deepEqual(todos.map((todo) => todo.key), ["devolver-RAIZ-001", "sin-llaves"]);
  assert.equal(todos[1].href, "/fundacion/campanas");
});

test("una campaña sin aporte bloqueado nombra a quien debe bloquearlo", () => {
  const todos = panelTodos({ campaigns: [item({ id: "RAIZ-002", matchLocked: false })], needs, canExecute: true });
  assert.equal(todos[0].key, "bloquear-RAIZ-002");
  assert.match(todos[0].detail, /Un donante anónimo/);
});

test("una campaña vencida sin aporte no pide nada", () => {
  const todos = panelTodos({ campaigns: [item({ status: "expired", matchLocked: false })], needs, canExecute: true });
  assert.deepEqual(todos, []);
});

test("sin necesidades activas, aparte de la general, sugiere publicar una", () => {
  const todos = panelTodos({ campaigns: [], needs: [need("GENERAL"), need("ARRIENDO-LUGAR", false)], canExecute: true });
  assert.deepEqual(todos.map((todo) => todo.key), ["sin-necesidades"]);
});

test("el día se cuenta en hora de Colombia", () => {
  assert.equal(bogotaDay(new Date("2026-12-13T03:30:00Z")), "2026-12-12");
  assert.equal(bogotaDay(new Date("2026-12-13T05:00:00Z")), "2026-12-13");
});

test("los meses con ingresos salen una vez, del más reciente al más antiguo y en hora de Colombia", () => {
  // Las 3:30 UTC del 1 de diciembre todavía son 30 de noviembre en Colombia.
  assert.equal(monthOf("2026-12-01T03:30:00Z"), "2026-11");
  assert.deepEqual(
    incomeMonths([
      { at: "2026-10-05T10:00:00-05:00" },
      { at: "2026-12-13T09:00:00-05:00" },
      { at: "2026-12-01T03:30:00Z" },
      { at: "2026-12-02T09:00:00-05:00" },
    ]),
    ["2026-12", "2026-11", "2026-10"],
  );
  assert.deepEqual(incomeMonths([]), []);
});

test("los totales por día incluyen los días vacíos y terminan hoy", () => {
  const now = new Date("2026-12-13T15:00:00-05:00");
  const totals = dailyTotals(
    [
      { at: "2026-12-13T09:00:00-05:00", amount: 0.1 },
      { at: "2026-12-13T10:00:00-05:00", amount: 0.2 },
      { at: "2026-12-11T23:50:00-05:00", amount: 5 },
      { at: "2026-12-01T10:00:00-05:00", amount: 99 },
    ],
    now,
    3,
  );
  assert.deepEqual(totals, [
    { day: "2026-12-11", amount: 5, count: 1 },
    { day: "2026-12-12", amount: 0, count: 0 },
    { day: "2026-12-13", amount: 0.3, count: 2 },
  ]);
});

test("lo recibido desde una fecha incluye ese instante y nada anterior", () => {
  const since = new Date("2026-12-01T00:00:00-05:00");
  const total = receivedSince(
    [
      { at: "2026-12-01T00:00:00-05:00", amount: 2 },
      { at: "2026-12-05T10:00:00-05:00", amount: 3.5 },
      { at: "2026-11-30T23:59:59-05:00", amount: 40 },
    ],
    since,
  );
  assert.equal(total, 5.5);
});

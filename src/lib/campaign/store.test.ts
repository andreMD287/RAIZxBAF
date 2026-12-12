import assert from "node:assert/strict";
import { test } from "node:test";
import {
  featuredCampaign,
  isRunning,
  nextCampaignId,
  parseCampaignFile,
  parseStoreFile,
  serializeCampaignFile,
  siteOrder,
  serializeStoreFile,
  upsertCampaign,
  upsertNeed,
} from "./store";
import type { Need } from "../needs/types";
import type { CampaignConfig, CampaignEventKind } from "./types";

const now = new Date("2026-12-12T12:00:00-05:00");

function campaign(id: string, overrides: Partial<CampaignConfig> = {}, events: CampaignEventKind[] = []): CampaignConfig {
  return {
    id,
    title: `Campaña ${id}`,
    foundationName: "Fundación de prueba",
    program: "Programa",
    matchDonorName: "Donante",
    goalAmount: "200",
    matchAmount: "200",
    startsAt: "2026-12-12T08:00:00-05:00",
    deadline: "2026-12-13T23:59:00-05:00",
    foundationAddress: "GFOUNDATION",
    matchDonorAddress: "GDONOR",
    verifierAddress: "GVERIFIER",
    resolverAddress: "GRESOLVER",
    escrowContractId: null,
    events: events.map((kind) => ({ kind, at: "2026-12-12T09:00:00-05:00", txUrl: "https://ejemplo/tx" })),
    ...overrides,
  };
}

test("el archivo con una sola campaña, como se guardaba antes, se sigue leyendo", () => {
  const legacy = JSON.stringify(campaign("RAIZ-001"));
  assert.deepEqual(parseCampaignFile(legacy), [campaign("RAIZ-001")]);
});

test("lo que se guarda se vuelve a leer igual", () => {
  const list = [campaign("RAIZ-001"), campaign("RAIZ-002")];
  assert.deepEqual(parseCampaignFile(serializeCampaignFile(list)), list);
});

test("un archivo con otra cosa se rechaza", () => {
  assert.throws(() => parseCampaignFile(JSON.stringify({ hola: 1 })));
});

test("guardar una campaña existente la reemplaza sin cambiar el orden", () => {
  const list = [campaign("RAIZ-001"), campaign("RAIZ-002")];
  const updated = upsertCampaign(list, campaign("RAIZ-001", { title: "Nuevo nombre" }));
  assert.deepEqual(updated.map((item) => item.id), ["RAIZ-001", "RAIZ-002"]);
  assert.equal(updated[0].title, "Nuevo nombre");
});

test("guardar una campaña nueva la agrega al final", () => {
  const updated = upsertCampaign([campaign("RAIZ-001")], campaign("RAIZ-002"));
  assert.deepEqual(updated.map((item) => item.id), ["RAIZ-001", "RAIZ-002"]);
});

test("una campaña deja de estar en curso al vencer, al entregarse o al devolverse el aporte", () => {
  assert.equal(isRunning(campaign("A"), now), true);
  assert.equal(isRunning(campaign("A", { deadline: "2026-12-11T23:59:00-05:00" }), now), false);
  assert.equal(isRunning(campaign("A", {}, ["match_locked", "match_released"]), now), false);
  assert.equal(isRunning(campaign("A", {}, ["match_locked", "match_refunded"]), now), false);
});

test("el sitio muestra primero la campaña en curso con el aporte ya bloqueado", () => {
  const locked = campaign("RAIZ-001", {}, ["match_locked"]);
  const waiting = campaign("RAIZ-002", { startsAt: "2026-12-12T10:00:00-05:00" });
  assert.equal(featuredCampaign([locked, waiting], now)?.id, "RAIZ-001");
});

test("entre campañas en curso iguales gana la más reciente", () => {
  const older = campaign("RAIZ-001", {}, ["match_locked"]);
  const newer = campaign("RAIZ-002", { startsAt: "2026-12-12T10:00:00-05:00" }, ["match_locked"]);
  assert.equal(featuredCampaign([older, newer], now)?.id, "RAIZ-002");
});

test("si ninguna está en curso se muestra la más reciente, y sin campañas no hay ninguna", () => {
  const done = campaign("RAIZ-001", {}, ["match_locked", "match_released"]);
  const expired = campaign("RAIZ-002", {
    startsAt: "2026-12-01T10:00:00-05:00",
    deadline: "2026-12-05T23:59:00-05:00",
  });
  assert.equal(featuredCampaign([done, expired], now)?.id, "RAIZ-001");
  assert.equal(featuredCampaign([], now), null);
});

test("el identificador nuevo sigue al mayor que exista", () => {
  assert.equal(nextCampaignId([]), "RAIZ-001");
  assert.equal(nextCampaignId([campaign("RAIZ-001"), campaign("RAIZ-007")]), "RAIZ-008");
  assert.equal(nextCampaignId([campaign("OTRA"), campaign("RAIZ-001-PRUEBA")]), "RAIZ-001");
});

const need = (id: string, overrides: Partial<Need> = {}): Need => ({
  id,
  title: `Necesidad ${id}`,
  description: "Para qué sirve.",
  monthlyGoal: null,
  active: true,
  createdAt: "2026-12-12T17:00:00.000Z",
  ...overrides,
});

test("un archivo que solo traía campañas se lee sin necesidades", () => {
  const raw = JSON.stringify({ campaigns: [campaign("RAIZ-001")] });
  assert.deepEqual(parseStoreFile(raw), { campaigns: [campaign("RAIZ-001")], needs: [] });
});

test("el archivo de una sola campaña también se lee sin necesidades", () => {
  const store = parseStoreFile(JSON.stringify(campaign("RAIZ-001")));
  assert.deepEqual(store.needs, []);
  assert.equal(store.campaigns.length, 1);
});

test("campañas y necesidades se guardan juntas y se vuelven a leer igual", () => {
  const store = { campaigns: [campaign("RAIZ-001")], needs: [need("ARRIENDO"), need("COMIDA")] };
  assert.deepEqual(parseStoreFile(serializeStoreFile(store)), store);
});

test("guardar una necesidad existente la reemplaza y una nueva va al final", () => {
  const list = [need("ARRIENDO"), need("COMIDA")];
  const paused = upsertNeed(list, need("ARRIENDO", { active: false }));
  assert.deepEqual(paused.map((item) => item.id), ["ARRIENDO", "COMIDA"]);
  assert.equal(paused[0].active, false);
  assert.deepEqual(upsertNeed(list, need("UTILES")).map((item) => item.id), ["ARRIENDO", "COMIDA", "UTILES"]);
});

test("el sitio ordena: en curso con aporte, luego terminadas, y al final las que no tienen aporte", () => {
  const running = campaign("RAIZ-001", {}, ["match_locked"]);
  const runningNewer = campaign("RAIZ-002", { startsAt: "2026-12-12T10:00:00-05:00" }, ["match_locked"]);
  const released = campaign("RAIZ-003", { startsAt: "2026-12-12T11:00:00-05:00" }, ["match_locked", "match_released"]);
  const expired = campaign(
    "RAIZ-004",
    { startsAt: "2026-12-01T10:00:00-05:00", deadline: "2026-12-05T23:59:00-05:00" },
    ["match_locked"],
  );
  const waiting = campaign("RAIZ-005", { startsAt: "2026-12-12T11:30:00-05:00" });
  const ordered = siteOrder([waiting, expired, running, released, runningNewer], now);
  assert.deepEqual(
    ordered.map((item) => item.id),
    ["RAIZ-002", "RAIZ-001", "RAIZ-003", "RAIZ-004", "RAIZ-005"],
  );
});

test("ordenar no cambia la lista original", () => {
  const list = [campaign("RAIZ-001"), campaign("RAIZ-002", {}, ["match_locked"])];
  siteOrder(list, now);
  assert.deepEqual(list.map((item) => item.id), ["RAIZ-001", "RAIZ-002"]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { newCampaignConfig, parseCampaignDraft, type CampaignDraft } from "./create";

const now = new Date("2026-12-12T12:00:00-05:00");

const form = {
  title: "  Granja  para todos ",
  program: "Arreglar el corral y comprar alimento para los animales de la granja.",
  matchDonorName: "Un donante anónimo",
  goalAmount: "150,50",
  matchAmount: "200",
  deadline: "2026-12-20T18:00",
};

function errorsOf(overrides: Record<string, unknown>) {
  const result = parseCampaignDraft({ ...form, ...overrides }, now);
  assert.equal(result.ok, false);
  return result.ok ? {} : result.errors;
}

test("un formulario completo queda limpio y con el plazo en hora de Colombia", () => {
  const result = parseCampaignDraft(form, now);
  assert.deepEqual(result, {
    ok: true,
    draft: {
      title: "Granja para todos",
      program: form.program,
      matchDonorName: "Un donante anónimo",
      goalAmount: "150.5",
      matchAmount: "200",
      deadline: "2026-12-20T18:00:00-05:00",
    },
  });
});

test("el plazo guardado es el mismo instante que eligió la fundación", () => {
  const result = parseCampaignDraft(form, now);
  assert.ok(result.ok);
  assert.equal(new Date(result.draft.deadline).toISOString(), "2026-12-20T23:00:00.000Z");
});

test("los textos vacíos o muy largos se marcan uno por uno", () => {
  const errors = errorsOf({ title: " ", program: "x".repeat(300), matchDonorName: "" });
  assert.ok(errors.title);
  assert.match(errors.program ?? "", /300 caracteres/);
  assert.ok(errors.matchDonorName);
  assert.equal(errors.goalAmount, undefined);
});

test("la meta y el aporte deben ser montos mayores que cero", () => {
  assert.ok(errorsOf({ goalAmount: "" }).goalAmount);
  assert.ok(errorsOf({ goalAmount: "0" }).goalAmount);
  assert.ok(errorsOf({ goalAmount: "-5" }).goalAmount);
  assert.ok(errorsOf({ matchAmount: "mucho" }).matchAmount);
  assert.ok(errorsOf({ matchAmount: "0,00" }).matchAmount);
});

test("un monto no lleva más de dos decimales ni pasa del tope", () => {
  assert.ok(errorsOf({ goalAmount: "10.123" }).goalAmount);
  assert.match(errorsOf({ matchAmount: "1000001" }).matchAmount ?? "", /máximo/);
  const atLimit = parseCampaignDraft({ ...form, matchAmount: "1000000" }, now);
  assert.equal(atLimit.ok && atLimit.draft.matchAmount, "1000000");
});

test("el monto acepta coma o punto y también un número", () => {
  const result = parseCampaignDraft({ ...form, goalAmount: "99.9", matchAmount: 50 }, now);
  assert.equal(result.ok && result.draft.goalAmount, "99.9");
  assert.equal(result.ok && result.draft.matchAmount, "50");
});

test("el plazo debe estar al menos una hora adelante", () => {
  assert.ok(errorsOf({ deadline: "2026-12-12T12:30" }).deadline);
  assert.ok(errorsOf({ deadline: "2026-12-11T18:00" }).deadline);
  const justEnough = parseCampaignDraft({ ...form, deadline: "2026-12-12T13:00" }, now);
  assert.equal(justEnough.ok, true);
});

test("el plazo no puede pasar de un año", () => {
  assert.match(errorsOf({ deadline: "2028-01-01T10:00" }).deadline ?? "", /un año/);
});

test("una fecha que no existe o mal escrita se rechaza", () => {
  assert.match(errorsOf({ deadline: "2027-02-31T10:00" }).deadline ?? "", /no existe/);
  assert.ok(errorsOf({ deadline: "20 de diciembre" }).deadline);
  assert.ok(errorsOf({ deadline: "" }).deadline);
  assert.ok(errorsOf({ deadline: "2026-12-20T25:00" }).deadline);
});

test("sin datos se marcan todos los campos", () => {
  const result = parseCampaignDraft(null, now);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(Object.keys(result.errors).sort(), [
    "deadline",
    "goalAmount",
    "matchAmount",
    "matchDonorName",
    "program",
    "title",
  ]);
});

test("una campaña nueva empieza ahora, sin contrato, sin donante y sin aporte bloqueado", () => {
  const draft: CampaignDraft = {
    title: "Granja para todos",
    program: "Programa",
    matchDonorName: "Un donante anónimo",
    goalAmount: "150.5",
    matchAmount: "200",
    deadline: "2026-12-20T18:00:00-05:00",
  };
  const config = newCampaignConfig(draft, {
    id: "RAIZ-002",
    foundationName: "Fundación de prueba",
    foundationAddress: "GFOUNDATION",
    verifierAddress: "GVERIFIER",
    resolverAddress: "GRESOLVER",
    now,
  });
  assert.equal(config.id, "RAIZ-002");
  assert.equal(config.startsAt, now.toISOString());
  assert.equal(config.deadline, draft.deadline);
  assert.equal(config.matchDonorAddress, "");
  assert.equal(config.escrowContractId, null);
  assert.deepEqual(config.events, []);
  assert.equal(config.foundationAddress, "GFOUNDATION");
  assert.equal(config.verifierAddress, "GVERIFIER");
  assert.equal(config.resolverAddress, "GRESOLVER");
});

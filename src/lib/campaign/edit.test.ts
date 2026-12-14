import assert from "node:assert/strict";
import { test } from "node:test";
import { CAMPAIGN_TEXT_LIMITS, parseCampaignTexts, withCampaignTexts } from "./edit";
import type { CampaignConfig } from "./types";

const valid = {
  title: "Brillo Compartido",
  program: "Acompañamiento diario para los niños y niñas.",
  matchDonorName: "Una empresa aliada",
};

test("unos textos completos se aceptan", () => {
  assert.deepEqual(parseCampaignTexts(valid), { ok: true, texts: valid });
});

test("los espacios sobrantes y los saltos de línea se limpian", () => {
  const result = parseCampaignTexts({ ...valid, title: "  Brillo \n  Compartido  " });
  assert.equal(result.ok && result.texts.title, "Brillo Compartido");
});

test("un campo vacío o que no es texto se rechaza con su explicación", () => {
  const result = parseCampaignTexts({ ...valid, title: "   ", program: 42 });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.errors.title ?? "", /no puede quedar vacío/);
  assert.match(result.errors.program ?? "", /no puede quedar vacío/);
  assert.equal(result.errors.matchDonorName, undefined);
});

test("un texto más largo que el máximo se rechaza diciendo cuánto se pasó", () => {
  const title = "a".repeat(CAMPAIGN_TEXT_LIMITS.title + 5);
  const result = parseCampaignTexts({ ...valid, title });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.errors.title ?? "", new RegExp(`${title.length} caracteres`));
});

test("un cuerpo vacío no rompe la revisión", () => {
  assert.equal(parseCampaignTexts(null).ok, false);
  assert.equal(parseCampaignTexts(undefined).ok, false);
});

test("cambiar los textos no toca la meta, el plazo ni el contrato", () => {
  const config = {
    id: "RAIZ-001",
    title: "Antes",
    program: "Antes",
    matchDonorName: "Antes",
    goalAmount: "200",
    matchAmount: "200",
    deadline: "2026-12-13T23:59:00-05:00",
    escrowContractId: "CABC",
    events: [{ kind: "match_locked", at: "2026-12-12T16:34:52Z", txUrl: "https://ejemplo/tx" }],
  } as CampaignConfig;
  const updated = withCampaignTexts(config, valid);
  assert.equal(updated.title, valid.title);
  assert.equal(updated.goalAmount, "200");
  assert.equal(updated.deadline, config.deadline);
  assert.equal(updated.escrowContractId, "CABC");
  assert.deepEqual(updated.events, config.events);
});

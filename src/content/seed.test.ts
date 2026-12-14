import assert from "node:assert/strict";
import { test } from "node:test";
import { CAMPAIGN_TEXT_LIMITS } from "../lib/campaign/edit";
import { seedStore } from "./seed";

/** Un número pegado a quienes atiende la fundación: «60 niños», «90 familias». */
const OWN_FIGURE = /\d[\d.]*\+?\s+(niños|niñas|familias|voluntarios)/i;

/**
 * Las cifras de la fundación viven en un solo sitio (`foundation.ts`). Los
 * textos con los que arranca el sitio no repiten números por su cuenta, para
 * que nunca digan algo distinto de lo que dice el inicio.
 */
test("la campaña inicial no trae cifras propias de la fundación", () => {
  for (const campaign of seedStore.campaigns) {
    assert.doesNotMatch(campaign.title, OWN_FIGURE, campaign.id);
    assert.doesNotMatch(campaign.program, OWN_FIGURE, campaign.id);
  }
});

test("las necesidades iniciales no traen cifras propias de la fundación", () => {
  for (const need of seedStore.needs) {
    assert.doesNotMatch(need.title, OWN_FIGURE, need.id);
    assert.doesNotMatch(need.description, OWN_FIGURE, need.id);
  }
});

/**
 * Quien llega a una campaña tiene que saber en qué se va a usar lo que done:
 * un nombre bonito no alcanza. Y el texto debe caber en el formulario del
 * panel, o la fundación no podría guardarlo al corregirle una coma.
 */
test("la campaña inicial dice para qué es y cabe en el formulario del panel", () => {
  for (const campaign of seedStore.campaigns) {
    assert.ok(campaign.program.length >= 80, `${campaign.id}: la descripción no dice para qué es`);
    assert.ok(campaign.program.length <= CAMPAIGN_TEXT_LIMITS.program, `${campaign.id}: descripción muy larga`);
    assert.ok(campaign.title.length <= CAMPAIGN_TEXT_LIMITS.title, `${campaign.id}: nombre muy largo`);
    assert.ok(
      campaign.matchDonorName.length <= CAMPAIGN_TEXT_LIMITS.matchDonorName,
      `${campaign.id}: nombre del aliado muy largo`,
    );
  }
});

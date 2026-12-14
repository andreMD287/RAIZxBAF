import assert from "node:assert/strict";
import { test } from "node:test";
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

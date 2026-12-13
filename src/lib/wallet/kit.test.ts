import assert from "node:assert/strict";
import { test } from "node:test";
import { FREIGHTER_LABEL, walletChoices } from "./kit";

const wallet = (productId: string, productName: string) => ({ productId, productName });

test("Freighter se muestra con sus dos nombres y de primera en la lista", () => {
  const choices = walletChoices([wallet("albedo", "Albedo"), wallet("varial", "Varial"), wallet("lobstr", "LOBSTR")]);
  assert.deepEqual(
    choices.map((choice) => choice.productName),
    [FREIGHTER_LABEL, "Albedo", "LOBSTR"],
  );
});

test("las demás billeteras conservan su nombre y su orden", () => {
  const choices = walletChoices([wallet("xbull", "xBull"), wallet("albedo", "Albedo")]);
  assert.deepEqual(choices, [wallet("xbull", "xBull"), wallet("albedo", "Albedo")]);
});

test("una lista sin Freighter queda igual", () => {
  assert.deepEqual(walletChoices([]), []);
});

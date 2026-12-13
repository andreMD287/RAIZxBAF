import assert from "node:assert/strict";
import { test } from "node:test";
import { FREIGHTER_LABEL, walletChoices } from "./kit";

const wallet = (productId: string, productName: string) => ({ productId, productName });

test("Freighter se muestra con sus dos nombres y de primera en la lista", () => {
  const choices = walletChoices([wallet("albedo", "Albedo"), wallet("varial", "Varial"), wallet("lobstr", "LOBSTR")]);
  assert.deepEqual(
    choices.map((choice) => choice.productName),
    [FREIGHTER_LABEL, "LOBSTR", "Albedo"],
  );
});

test("solo se ofrecen las billeteras conocidas, en un orden fijo", () => {
  const choices = walletChoices([
    wallet("ghostsig", "GHOSTSIG"),
    wallet("albedo", "Albedo"),
    wallet("fordefi", "Fordefi"),
    wallet("xbull", "xBull"),
    wallet("metamask", "MetaMask"),
  ]);
  assert.deepEqual(choices, [wallet("xbull", "xBull"), wallet("albedo", "Albedo")]);
});

test("una lista vacía queda vacía", () => {
  assert.deepEqual(walletChoices([]), []);
});

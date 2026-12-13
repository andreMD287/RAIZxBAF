import assert from "node:assert/strict";
import { test } from "node:test";
import { PUBLIC_MESSAGES, publicError } from "./public-error";

test("un fallo inesperado no llega a la pantalla: se anota y se devuelve un texto general", (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const failure = new Error("Horizon respondió 503 al leer los pagos");

  const shown = publicError(failure, "api/ingresos");

  assert.equal(shown, PUBLIC_MESSAGES.load);
  assert.doesNotMatch(shown, /Horizon|503/);
  assert.equal(logged.mock.callCount(), 1);
  assert.deepEqual(logged.mock.calls[0].arguments, ["[api/ingresos]", failure]);
});

test("se puede elegir el texto según lo que la persona estaba haciendo", (t) => {
  t.mock.method(console, "error", () => {});
  const shown = publicError(new Error("fetch failed"), "api/fundacion/campana", PUBLIC_MESSAGES.save);
  assert.equal(shown, PUBLIC_MESSAGES.save);
});

test("ningún texto general habla de la red de pruebas, de servidores ni de llaves", () => {
  for (const message of Object.values(PUBLIC_MESSAGES)) {
    assert.doesNotMatch(message, /testnet|red de pruebas|servidor|llave|base de datos|wallet/i);
  }
});

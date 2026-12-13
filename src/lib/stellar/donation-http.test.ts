import assert from "node:assert/strict";
import { test } from "node:test";
import { PUBLIC_MESSAGES } from "../http/public-error";
import { donationErrorResponse, rejectionMessage, requiredText } from "./donation-http";
import { DonationError } from "./donation-tx";

/** Un rechazo de la red con la forma en que lo entrega el SDK. */
const rejection = (transaction: string, operations: string[] = []) => ({
  response: { data: { extras: { result_codes: { transaction, operations } } } },
});

async function shown(response: Response) {
  return { status: response.status, ...((await response.json()) as { error: string; code: string }) };
}

test("un rechazo de la red se explica sin mostrar sus códigos", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const result = await shown(donationErrorResponse(rejection("tx_failed", ["op_no_trust"])));

  assert.equal(result.status, 400);
  assert.equal(result.code, "rejected_by_network");
  assert.doesNotMatch(result.error, /tx_|op_/);
  // Los códigos quedan en el registro para quien mantiene el sitio.
  assert.match(String(logged.mock.calls[0].arguments[1]), /op_no_trust/);
});

test("los rechazos conocidos le dicen al donante qué hacer", () => {
  assert.match(rejectionMessage({ transaction: "tx_failed", operations: ["op_underfunded"] }), /Baja el monto o agrega saldo/);
  assert.match(rejectionMessage({ transaction: "tx_failed", operations: ["op_src_no_trust"] }), /USDC activado.*«Cómo donar»/);
  assert.match(rejectionMessage({ transaction: "tx_too_late" }), /Vuelve a intentar la donación/);
});

test("ningún rechazo habla de wallet ni de la red de pruebas", () => {
  const cases = [
    { transaction: "tx_too_late" },
    { transaction: "tx_bad_seq" },
    { transaction: "tx_bad_auth" },
    { transaction: "tx_insufficient_balance" },
    { transaction: "tx_failed", operations: ["op_underfunded"] },
    { transaction: "tx_failed", operations: ["op_src_no_trust"] },
    { transaction: "tx_failed", operations: ["op_line_full"] },
  ];
  for (const codes of cases) {
    assert.doesNotMatch(rejectionMessage(codes), /wallet|testnet|red de pruebas|tx_|op_/i);
  }
});

test("un fallo después de enviar no afirma que no pasó nada", async (t) => {
  t.mock.method(console, "error", () => {});
  const timeout = new Error("timeout of 60000ms exceeded");

  const before = await shown(donationErrorResponse(timeout));
  const after = await shown(donationErrorResponse(timeout, { sent: true }));

  assert.equal(before.status, 500);
  assert.equal(before.code, "unexpected");
  assert.doesNotMatch(before.error, /timeout/);
  assert.equal(after.status, 500);
  assert.equal(after.code, "unexpected");
  assert.match(after.error, /revisa en tu billetera si el monto ya salió/);
  assert.doesNotMatch(after.error, /timeout/);
});

test("un error pensado para el donante se muestra tal cual y su detalle va al registro", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const error = new DonationError("invalid_transaction", "Texto para el donante.", "detalle interno");

  const result = await shown(donationErrorResponse(error));

  assert.deepEqual(result, { status: 400, error: "Texto para el donante.", code: "invalid_transaction" });
  assert.equal(logged.mock.calls[0].arguments[1], "detalle interno");
});

test("si falta un dato de la petición no se nombra el campo", () => {
  assert.equal(requiredText({ donor: " GABC " }, "donor"), "GABC");
  assert.throws(
    () => requiredText({}, "signedXdr"),
    (error: unknown) =>
      error instanceof DonationError &&
      error.code === "invalid_transaction" &&
      error.message === PUBLIC_MESSAGES.incomplete &&
      !error.message.includes("signedXdr"),
  );
});

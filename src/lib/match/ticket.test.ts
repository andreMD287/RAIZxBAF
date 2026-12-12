import assert from "node:assert/strict";
import { test } from "node:test";
import { createLockTicket, readLockTicket } from "./ticket";

const secret = "llave-de-prueba";
const data = {
  campaignId: "RAIZ-002",
  txHash: "ab".repeat(32),
  donor: "GDONANTE",
};

test("el comprobante de la transacción preparada devuelve la wallet del donante", () => {
  const ticket = createLockTicket(data, secret);
  assert.equal(readLockTicket(ticket, data, secret), "GDONANTE");
});

test("no sirve para otra campaña", () => {
  const ticket = createLockTicket(data, secret);
  assert.equal(readLockTicket(ticket, { ...data, campaignId: "RAIZ-003" }, secret), null);
});

test("no sirve para otra transacción", () => {
  const ticket = createLockTicket(data, secret);
  assert.equal(readLockTicket(ticket, { ...data, txHash: "cd".repeat(32) }, secret), null);
});

test("no sirve si le cambian la wallet", () => {
  const ticket = createLockTicket(data, secret).replace("GDONANTE", "GOTRA");
  assert.equal(readLockTicket(ticket, data, secret), null);
});

test("no sirve con otra llave del servidor", () => {
  const ticket = createLockTicket(data, secret);
  assert.equal(readLockTicket(ticket, data, "otra-llave"), null);
});

test("un comprobante alterado, incompleto o que no es texto se rechaza", () => {
  const ticket = createLockTicket(data, secret);
  const altered = ticket.slice(0, -1) + (ticket.endsWith("0") ? "1" : "0");
  assert.equal(readLockTicket(altered, data, secret), null);
  assert.equal(readLockTicket("GDONANTE", data, secret), null);
  assert.equal(readLockTicket(`${ticket}.extra`, data, secret), null);
  assert.equal(readLockTicket("", data, secret), null);
  assert.equal(readLockTicket(undefined, data, secret), null);
  assert.equal(readLockTicket(42, data, secret), null);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE } from "../stellar/network";
import { buildSignInChallenge, SignInError, verifySignInChallenge } from "./challenge";
import { createSessionToken, newSession, readSessionToken, SESSION_HOURS } from "./session";

const SECRET = "llave-de-prueba";
const server = Keypair.random();
const foundation = Keypair.random();

/** Lo que hace la billetera: agregar su firma al reto. */
function signChallenge(xdr: string, signer: Keypair): string {
  const tx = TransactionBuilder.fromXDR(xdr, NETWORK_PASSPHRASE);
  tx.sign(signer);
  return tx.toXDR();
}

test("un reto firmado por la billetera devuelve su dirección", () => {
  const challenge = buildSignInChallenge(server, foundation.publicKey());
  const signed = signChallenge(challenge, foundation);
  assert.equal(verifySignInChallenge(server, signed), foundation.publicKey());
});

test("un reto sin la firma de la billetera no sirve para entrar", () => {
  const challenge = buildSignInChallenge(server, foundation.publicKey());
  assert.throws(() => verifySignInChallenge(server, challenge), SignInError);
});

test("firmar con otra billetera no sirve para entrar como la fundación", () => {
  const challenge = buildSignInChallenge(server, foundation.publicKey());
  const signed = signChallenge(challenge, Keypair.random());
  assert.throws(() => verifySignInChallenge(server, signed), SignInError);
});

test("un reto emitido por otro servidor se rechaza", () => {
  const challenge = buildSignInChallenge(Keypair.random(), foundation.publicKey());
  const signed = signChallenge(challenge, foundation);
  assert.throws(() => verifySignInChallenge(server, signed), SignInError);
});

test("una dirección mal escrita no genera reto", () => {
  assert.throws(() => buildSignInChallenge(server, "no-es-una-billetera"), SignInError);
});

test("la sesión se lee solo con la llave con la que se firmó", () => {
  const session = newSession(foundation.publicKey());
  const token = createSessionToken(session, SECRET);
  assert.deepEqual(readSessionToken(token, SECRET), session);
  assert.equal(readSessionToken(token, "otra-llave"), null);
});

test("cambiar el contenido de la sesión la invalida", () => {
  const token = createSessionToken(newSession(foundation.publicKey()), SECRET);
  const [, signature] = token.split(".");
  const forged = Buffer.from(
    JSON.stringify({ address: Keypair.random().publicKey(), expiresAt: Date.now() + 1e9 }),
  ).toString("base64url");
  assert.equal(readSessionToken(`${forged}.${signature}`, SECRET), null);
});

test("la sesión vence después de una jornada", () => {
  const start = new Date("2026-12-12T08:00:00-05:00");
  const token = createSessionToken(newSession(foundation.publicKey(), start), SECRET);
  const during = new Date(start.getTime() + (SESSION_HOURS - 1) * 3600_000);
  const after = new Date(start.getTime() + (SESSION_HOURS + 1) * 3600_000);
  assert.notEqual(readSessionToken(token, SECRET, during), null);
  assert.equal(readSessionToken(token, SECRET, after), null);
});

test("un texto vacío o mal formado no es una sesión", () => {
  assert.equal(readSessionToken(undefined, SECRET), null);
  assert.equal(readSessionToken("", SECRET), null);
  assert.equal(readSessionToken("solo-una-parte", SECRET), null);
  assert.equal(readSessionToken("a.b.c", SECRET), null);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { USDC_ISSUER } from "./network";
import { walletStatusFrom } from "./wallet-status";

test("una cuenta que la red no conoce todavía no está lista", () => {
  assert.deepEqual(walletStatusFrom(404, null), { state: "no_account" });
});

test("una cuenta sin la moneda USDC activada lo dice", () => {
  const account = { balances: [{ balance: "9999.0000000" }] };
  assert.deepEqual(walletStatusFrom(200, account), { state: "no_usdc" });
});

test("solo cuenta el USDC del emisor que usa el sitio", () => {
  const account = {
    balances: [
      { asset_code: "USDC", asset_issuer: "GOTRO", balance: "500.0000000" },
      { balance: "10.0000000" },
    ],
  };
  assert.deepEqual(walletStatusFrom(200, account), { state: "no_usdc" });
});

test("con USDC activado devuelve el saldo disponible", () => {
  const account = {
    balances: [
      { balance: "10.0000000" },
      { asset_code: "USDC", asset_issuer: USDC_ISSUER, balance: "63.1000000" },
    ],
  };
  assert.deepEqual(walletStatusFrom(200, account), { state: "ready", usdc: 63.1 });
});

test("USDC activado y sin saldo es cero, no un error", () => {
  const account = { balances: [{ asset_code: "USDC", asset_issuer: USDC_ISSUER, balance: "0.0000000" }] };
  assert.deepEqual(walletStatusFrom(200, account), { state: "ready", usdc: 0 });
});

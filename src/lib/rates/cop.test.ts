import assert from "node:assert/strict";
import { test } from "node:test";
import { approxCop, copPerUsdFrom, formatCop, usdcToCover } from "./cop";

test("lee la tasa de la respuesta de datos abiertos", () => {
  const body = [{ valor: "3507.07", unidad: "COP", vigenciadesde: "2026-12-12T00:00:00.000" }];
  assert.equal(copPerUsdFrom(body), 3507.07);
});

test("una respuesta vacía o con otra forma no da tasa", () => {
  assert.equal(copPerUsdFrom([]), null);
  assert.equal(copPerUsdFrom({ valor: "3500" }), null);
  assert.equal(copPerUsdFrom(null), null);
});

test("un valor que no puede ser una tasa se descarta", () => {
  assert.equal(copPerUsdFrom([{ valor: "0" }]), null);
  assert.equal(copPerUsdFrom([{ valor: "abc" }]), null);
  assert.equal(copPerUsdFrom([{ valor: "350000" }]), null);
});

test("el equivalente en pesos se redondea a la centena", () => {
  assert.equal(approxCop(10, 3507.07), 35100);
  assert.equal(approxCop(2.5, 3507.07), 8800);
  assert.equal(approxCop(0, 3507.07), 0);
});

test("un monto en pesos se cubre con USDC enteros, redondeando hacia arriba", () => {
  assert.equal(usdcToCover(50_000, 3507.07), 15);
  assert.equal(usdcToCover(150_000, 3507.07), 43);
  assert.equal(usdcToCover(400_000, 4000), 100);
});

test("los pesos se escriben con punto de miles y sin decimales", () => {
  assert.equal(formatCop(35100), "$35.100");
  assert.equal(formatCop(1250000), "$1.250.000");
});

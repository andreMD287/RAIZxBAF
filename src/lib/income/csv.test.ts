import assert from "node:assert/strict";
import { test } from "node:test";
import { incomeCsv } from "./csv";
import type { IncomeItem } from "./types";

const item = (overrides: Partial<IncomeItem> = {}): IncomeItem => ({
  kind: "campaign",
  from: "GDONANTE",
  fromShort: "GDON…ANTE",
  amount: 25,
  at: "2026-12-12T15:36:22Z",
  txHash: "aaa",
  txUrl: "https://stellar.expert/explorer/testnet/tx/aaa",
  campaignId: "RAIZ-001",
  campaignTitle: "Brillo Compartido",
  needId: null,
  needTitle: null,
  ...overrides,
});

const lines = (csv: string) => csv.replace(/^﻿/, "").trimEnd().split("\r\n");

test("el archivo trae encabezados y una fila por ingreso", () => {
  const csv = incomeCsv({ asset: "USDC", items: [item(), item({ txHash: "bbb" })] });
  const [header, ...rows] = lines(csv);
  assert.equal(header, "Fecha;Hora;Origen;Destino;Billetera;Monto;Moneda;Comprobante");
  assert.equal(rows.length, 2);
});

test("la fecha va en hora de Colombia y el monto con coma decimal", () => {
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [item({ amount: 199.4 })] }));
  const cells = row.split(";");
  assert.equal(cells[0], "12/12/2026");
  assert.equal(cells[1], "10:36");
  assert.equal(cells[2], "Donación a campaña");
  assert.equal(cells[5], "199,40");
  assert.equal(cells[6], "USDC");
});

test("una donación para una necesidad muestra la necesidad como destino", () => {
  const forNeed = item({
    kind: "need",
    campaignId: null,
    campaignTitle: null,
    needId: "ARRIENDO-LUGAR",
    needTitle: "Arriendo del lugar",
  });
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [forNeed] }));
  assert.equal(row.split(";")[2], "Donación a necesidad");
  assert.equal(row.split(";")[3], "Arriendo del lugar");
});

test("una donación general se distingue y no tiene destino", () => {
  const general = item({ kind: "general", campaignId: null, campaignTitle: null });
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [general] }));
  assert.equal(row.split(";")[2], "Donde más se necesite");
  assert.equal(row.split(";")[3], "");
});

test("un ingreso sin campaña deja la columna vacía", () => {
  const other = item({ kind: "other", campaignId: null, campaignTitle: null });
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [other] }));
  assert.equal(row.split(";")[2], "Otro ingreso");
  assert.equal(row.split(";")[3], "");
});

test("un nombre de campaña con punto y coma o comillas no rompe las columnas", () => {
  const tricky = item({ campaignTitle: 'Brillo; "Compartido"' });
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [tricky] }));
  assert.ok(row.includes('"Brillo; ""Compartido"""'));
});

test("un texto que Excel leería como fórmula queda neutralizado", () => {
  const formula = item({ campaignTitle: "=HYPERLINK(1)" });
  const [, row] = lines(incomeCsv({ asset: "USDC", items: [formula] }));
  assert.equal(row.split(";")[3], "'=HYPERLINK(1)");
});

test("el archivo empieza con la marca que Excel necesita para las tildes", () => {
  assert.ok(incomeCsv({ asset: "USDC", items: [] }).startsWith("﻿"));
});

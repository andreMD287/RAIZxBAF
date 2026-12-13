import type { IncomeItem, IncomeView } from "./types";

/**
 * Los ingresos como archivo para abrir en Excel o entregar a contabilidad.
 * Usa punto y coma y coma decimal, que es como Excel lee los archivos en español.
 */

const HEADERS = ["Fecha", "Hora", "Origen", "Destino", "Billetera", "Monto", "Moneda", "Comprobante"];

const ORIGIN: Record<IncomeItem["kind"], string> = {
  campaign: "Donación a campaña",
  match: "Aporte de contrapartida",
  need: "Donación a necesidad",
  general: "Donde más se necesite",
  other: "Otro ingreso",
};

/** Encierra entre comillas lo que pueda romper una columna. */
function cell(value: string): string {
  // Excel ejecuta como fórmula lo que empieza por estos signos: se neutraliza con un apóstrofo.
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const TIME_ZONE = "America/Bogota";

function row(item: IncomeItem, asset: string): string {
  const at = new Date(item.at);
  return [
    at.toLocaleDateString("es-CO", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }),
    at.toLocaleTimeString("es-CO", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }),
    ORIGIN[item.kind],
    // El destino es la campaña o la necesidad; una donación general no tiene.
    item.campaignTitle ?? item.needTitle ?? "",
    item.from,
    item.amount.toFixed(2).replace(".", ","),
    asset,
    item.txUrl,
  ]
    .map(cell)
    .join(";");
}

export function incomeCsv(view: Pick<IncomeView, "items" | "asset">): string {
  const lines = [HEADERS.join(";"), ...view.items.map((item) => row(item, view.asset))];
  // La marca inicial le dice a Excel que el archivo trae tildes en UTF-8.
  return `﻿${lines.join("\r\n")}\r\n`;
}

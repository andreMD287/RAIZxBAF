/** GABC…WXYZ: suficiente para reconocer la cuenta sin llenar la pantalla. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/** Montos como se escriben en Colombia: 1.250,5 */
export function money(amount: number): string {
  return amount.toLocaleString("es-CO", { maximumFractionDigits: 2 });
}

/** 12 dic 2026, 11:59 p. m. Siempre en hora de Colombia, esté donde esté quien mira. */
export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  });
}

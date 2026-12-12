/**
 * Los montos en Stellar tienen 7 decimales. Para comparar contra la meta
 * se trabaja en enteros (stroops) y así se evita el error de los flotantes.
 */
const STROOPS_PER_UNIT = BigInt(10_000_000);
const AMOUNT_PATTERN = /^\d+(\.\d{1,7})?$/;

export function toStroops(amount: string): bigint {
  const text = amount.trim();
  if (!AMOUNT_PATTERN.test(text)) {
    throw new Error(`Monto inválido: "${amount}"`);
  }
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * STROOPS_PER_UNIT + BigInt(fraction.padEnd(7, "0"));
}

/** Texto con 7 decimales, el formato que esperan las operaciones de Stellar. */
export function stroopsToAmount(stroops: bigint): string {
  const whole = stroops / STROOPS_PER_UNIT;
  const fraction = (stroops % STROOPS_PER_UNIT).toString().padStart(7, "0");
  return `${whole}.${fraction}`;
}

/** Solo para mostrar en pantalla; nunca para decidir si la meta se cumplió. */
export function stroopsToNumber(stroops: bigint): number {
  return Number(stroopsToAmount(stroops));
}

export function sumStroops(amounts: bigint[]): bigint {
  return amounts.reduce((total, amount) => total + amount, BigInt(0));
}

/**
 * Cuántos pesos colombianos vale un dólar, según la tasa representativa del
 * mercado (TRM) que publica el Estado en datos.gov.co. Sirve para mostrar un
 * equivalente aproximado junto a los montos en USDC; no interviene en ningún
 * pago.
 */
const SOURCE =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC";

/** La tasa cambia una vez al día: no hace falta pedirla más seguido. */
const FRESH_MS = 6 * 60 * 60 * 1000;

/** Fuera de este rango el dato es un error de la fuente, no una tasa. */
const MIN_RATE = 1000;
const MAX_RATE = 20000;

/** Lee la tasa de la respuesta de la fuente; null si no trae un valor creíble. */
export function copPerUsdFrom(body: unknown): number | null {
  if (!Array.isArray(body) || body.length === 0) return null;
  const row = body[0] as { valor?: unknown };
  const rate = Number(row?.valor);
  if (!Number.isFinite(rate) || rate < MIN_RATE || rate > MAX_RATE) return null;
  return rate;
}

/** El equivalente en pesos, redondeado a la centena: es una referencia, no una cifra exacta. */
export function approxCop(usd: number, copPerUsd: number): number {
  return Math.round((usd * copPerUsd) / 100) * 100;
}

/** Cuántos USDC enteros hacen falta para cubrir un monto en pesos. */
export function usdcToCover(pesos: number, copPerUsd: number): number {
  return Math.ceil(pesos / copPerUsd);
}

/** $35.100 */
export function formatCop(pesos: number): string {
  return `$${pesos.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
}

let cached: { rate: number; at: number } | null = null;

/**
 * La tasa de hoy. Si la fuente no responde se usa la última conocida, y si
 * nunca se ha podido leer devuelve null: el sitio simplemente no muestra pesos.
 */
export async function fetchCopPerUsd(now: number = Date.now()): Promise<number | null> {
  if (cached && now - cached.at < FRESH_MS) return cached.rate;
  try {
    const response = await fetch(SOURCE, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`La fuente de la tasa respondió ${response.status}`);
    const rate = copPerUsdFrom(await response.json());
    if (rate === null) throw new Error("La fuente de la tasa no trajo un valor creíble");
    cached = { rate, at: now };
    return rate;
  } catch (error) {
    console.error("[tasa]", error);
    return cached?.rate ?? null;
  }
}

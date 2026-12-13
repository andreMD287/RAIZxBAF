import { connection } from "next/server";
import { fetchCopPerUsd } from "@/lib/rates/cop";

/**
 * La tasa del dólar en pesos colombianos (TRM oficial), para mostrar un
 * equivalente aproximado junto a los montos. Si no se puede leer, el sitio
 * sigue funcionando y solo deja de mostrar pesos.
 */
export async function GET() {
  await connection();
  const copPerUsd = await fetchCopPerUsd();
  if (copPerUsd === null) {
    return Response.json({ error: "La tasa no está disponible en este momento." }, { status: 503 });
  }
  return Response.json({ copPerUsd });
}

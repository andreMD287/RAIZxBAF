import { connection } from "next/server";
import { loadCampaigns } from "@/lib/campaign/load";

/**
 * Todas las campañas de la fundación con su avance leído de la red: primero
 * las que están en curso, luego las terminadas y al final las que todavía
 * esperan a que su donante bloquee el aporte.
 */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadCampaigns());
  } catch (error) {
    console.error(error);
    return Response.json({ error: "No se pudieron leer las campañas." }, { status: 500 });
  }
}

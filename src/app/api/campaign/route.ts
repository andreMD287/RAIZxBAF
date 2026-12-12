import { connection } from "next/server";
import { loadCampaign } from "@/lib/campaign/load";

/** Estado actual de la campaña, calculado en cada petición con lo que hay en la red. */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadCampaign());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: message }, { status: 500 });
  }
}

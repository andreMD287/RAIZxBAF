import { connection } from "next/server";
import { CampaignNotFoundError } from "@/lib/campaign/config";
import { loadCampaign } from "@/lib/campaign/load";

/**
 * Estado actual de una campaña, calculado en cada petición con lo que hay en
 * la red. Con ?id= devuelve esa campaña; sin él, la que el sitio muestra primero.
 */
export async function GET(request: Request) {
  await connection();
  try {
    const id = new URL(request.url).searchParams.get("id")?.trim().toUpperCase() || undefined;
    return Response.json(await loadCampaign(new Date(), id));
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: message }, { status: 500 });
  }
}

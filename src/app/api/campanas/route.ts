import { after, connection } from "next/server";
import { loadCampaigns } from "@/lib/campaign/load";
import { publicError } from "@/lib/http/public-error";
import { dueForSettlement, settleDueCampaigns } from "@/lib/verifier/settle";

/** Entregar o devolver un aporte toma varios pasos en la red. */
export const maxDuration = 60;

/**
 * Todas las campañas de la fundación con su avance leído de la red: primero
 * las que están en curso, luego las terminadas y al final las que todavía
 * esperan a que su donante bloquee el aporte.
 *
 * Si alguna ya cumplió la meta o venció, después de responder el servidor
 * aplica su regla: entrega el aporte o lo devuelve. Así no depende de que
 * alguien del equipo entre al panel.
 */
export async function GET() {
  await connection();
  try {
    const campaigns = await loadCampaigns();
    if (dueForSettlement(campaigns).length > 0) after(() => settleDueCampaigns(campaigns));
    return Response.json(campaigns);
  } catch (error) {
    return Response.json({ error: publicError(error, "api/campanas") }, { status: 500 });
  }
}

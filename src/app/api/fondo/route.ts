import { connection } from "next/server";
import { publicError } from "@/lib/http/public-error";
import { loadGeneralFund } from "@/lib/needs/load";

/**
 * Cuánto ha recibido la fundación para usar donde más se necesite. Es lo único
 * que se publica: en qué lo gasta (arriendo, comida) es un asunto interno suyo.
 */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadGeneralFund());
  } catch (error) {
    return Response.json({ error: publicError(error, "api/fondo") }, { status: 500 });
  }
}

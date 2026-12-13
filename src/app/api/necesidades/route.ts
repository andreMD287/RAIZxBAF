import { connection } from "next/server";
import { publicError } from "@/lib/http/public-error";
import { loadNeeds } from "@/lib/needs/load";

/**
 * Para qué pide donaciones la fundación y cuánto ha recibido para cada cosa.
 * Es información pública. Incluye las necesidades en pausa, marcadas como tales.
 */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadNeeds());
  } catch (error) {
    return Response.json({ error: publicError(error, "api/necesidades") }, { status: 500 });
  }
}

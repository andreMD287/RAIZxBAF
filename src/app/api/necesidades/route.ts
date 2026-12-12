import { connection } from "next/server";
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
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: message }, { status: 500 });
  }
}

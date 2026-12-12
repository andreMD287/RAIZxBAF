import { connection } from "next/server";
import { loadIncome } from "@/lib/income/load";

/** Todo el USDC que ha recibido la fundación. Es información pública: está en la red. */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadIncome());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: message }, { status: 500 });
  }
}

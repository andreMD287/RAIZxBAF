import { connection } from "next/server";
import { publicError } from "@/lib/http/public-error";
import { loadIncome } from "@/lib/income/load";

/** Todo el USDC que ha recibido la fundación. Es información pública: está en la red. */
export async function GET() {
  await connection();
  try {
    return Response.json(await loadIncome());
  } catch (error) {
    return Response.json({ error: publicError(error, "api/ingresos") }, { status: 500 });
  }
}

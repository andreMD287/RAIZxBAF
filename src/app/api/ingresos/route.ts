import { connection } from "next/server";
import { publicError } from "@/lib/http/public-error";
import { loadIncome } from "@/lib/income/load";
import { publicIncomeView } from "@/lib/income/public";

/**
 * Todo el USDC que ha recibido la fundación. Es información pública: está en
 * la red. Lo que no se publica es para qué necesidad interna llegó cada donación.
 */
export async function GET() {
  await connection();
  try {
    return Response.json(publicIncomeView(await loadIncome()));
  } catch (error) {
    return Response.json({ error: publicError(error, "api/ingresos") }, { status: 500 });
  }
}

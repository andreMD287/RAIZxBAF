import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { publicError } from "@/lib/http/public-error";
import { incomeCsv } from "@/lib/income/csv";
import { loadIncome } from "@/lib/income/load";

/** Los ingresos de la fundación como archivo para Excel o contabilidad. */
export async function GET() {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const income = await loadIncome();
    const day = new Date().toISOString().slice(0, 10);
    return new Response(incomeCsv(income), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ingresos-${day}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return Response.json(
      {
        error: publicError(
          error,
          "api/fundacion/ingresos",
          "No pudimos preparar el archivo. Vuelve a intentar en un momento.",
        ),
      },
      { status: 500 },
    );
  }
}

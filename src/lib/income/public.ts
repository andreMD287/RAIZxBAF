import type { IncomeView } from "./types";

/**
 * Los ingresos tal como los ve cualquiera en Transparencia y en "Mis
 * donaciones". Para qué usa la fundación cada peso (arriendo, comida) es un
 * asunto interno suyo: aquí una donación que llegó marcada para una necesidad
 * se cuenta como "donde más se necesite", sin el nombre de la necesidad.
 * El panel de la fundación sigue viendo el detalle completo.
 */
export function publicIncomeView(view: IncomeView): IncomeView {
  return {
    ...view,
    summary: {
      ...view.summary,
      fromGeneral: Math.round((view.summary.fromGeneral + view.summary.fromNeeds) * 1e7) / 1e7,
      fromNeeds: 0,
    },
    items: view.items.map((item) =>
      item.kind === "need" ? { ...item, kind: "general", needId: null, needTitle: null } : item,
    ),
  };
}

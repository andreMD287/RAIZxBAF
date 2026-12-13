import { IncomeSection } from "@/components/panel/IncomeSection";

// La sección solo se muestra con la sesión abierta, que se comprueba en cada visita.
export const instant = false;

/** Todo lo que ha entrado a la cuenta, con filtro y descarga. */
export default function IncomeSectionPage() {
  return <IncomeSection />;
}

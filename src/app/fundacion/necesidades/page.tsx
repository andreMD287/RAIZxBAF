import { NeedsSection } from "@/components/panel/NeedsSection";

// La sección solo se muestra con la sesión abierta, que se comprueba en cada visita.
export const instant = false;

/** Para qué pide donaciones la fundación todo el año. */
export default function NeedsSectionPage() {
  return <NeedsSection />;
}

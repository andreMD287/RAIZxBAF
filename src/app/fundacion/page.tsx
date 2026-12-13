import { Overview } from "@/components/panel/Overview";

// La sección solo se muestra con la sesión abierta, que se comprueba en cada visita.
export const instant = false;

/** El resumen: lo primero que ve la fundación al entrar. */
export default function FoundationPage() {
  return <Overview />;
}

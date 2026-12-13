import { PAGE } from "../ui";

/**
 * El sitio está en piloto: funciona de punta a punta, pero con USDC de prueba.
 * Se dice una sola vez, arriba de todas las páginas, para que nadie crea que
 * está moviendo dinero real.
 */
export function PilotNotice() {
  return (
    <div className="border-b-2 border-ink bg-ink text-on-ink">
      <p className={`${PAGE} py-1.5 text-center text-sm`}>
        <span className="font-semibold text-palette-2">Versión piloto.</span> Las donaciones se hacen
        con USDC de prueba: todavía no se mueve dinero real.
      </p>
    </div>
  );
}

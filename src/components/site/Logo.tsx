import Image from "next/image";
import emblem from "@/assets/emblema-fundacion.png";
import fullLogo from "@/assets/logo-fundacion.png";

/**
 * Marca de la fundación en pequeño: el emblema de su logo oficial (el árbol y
 * el sol), sin el texto, que a este tamaño no se alcanza a leer. Va siempre
 * junto al nombre escrito, por eso no lleva texto alternativo.
 */
export function Logo({
  className = "size-8",
  tone = "dark",
}: {
  className?: string;
  /** "light" para ponerla sobre el fondo oscuro: el emblema va en un círculo claro. */
  tone?: "dark" | "light";
}) {
  if (tone === "light") {
    return (
      <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-background p-1 ${className}`}>
        <Image src={emblem} alt="" sizes="96px" className="size-full object-contain" />
      </span>
    );
  }
  return <Image src={emblem} alt="" aria-hidden="true" sizes="96px" className={`shrink-0 object-contain ${className}`} />;
}

/** El logo oficial completo, con el nombre de la fundación. */
export function FoundationLogo({ className = "w-40" }: { className?: string }) {
  return (
    <Image
      src={fullLogo}
      alt="Logo de la Fundación Semillas de Amor La Calera"
      sizes="(min-width: 640px) 208px, 160px"
      className={`h-auto ${className}`}
    />
  );
}

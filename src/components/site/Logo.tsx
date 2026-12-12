/** Marca de la fundación: una semilla que brota, con los colores de la paleta. */
export function Logo({
  className = "size-8",
  tone = "dark",
}: {
  className?: string;
  /** "light" para ponerla sobre el fondo oscuro. */
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`shrink-0 ${className}`}>
      <circle cx="16" cy="16" r="16" className={light ? "fill-palette-2" : "fill-ink"} />
      <path
        d="M16 25V13"
        className={light ? "stroke-ink" : "stroke-palette-4"}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M16 16c-5.2 0-7.5-2.6-7.5-6.4 4.6 0 7.5 2 7.5 6.4Z" className="fill-palette-5" />
      <path d="M16 13.4c0-4.2 2.6-6.4 7-6.4 0 4-2.2 6.4-7 6.4Z" className="fill-palette-1" />
    </svg>
  );
}

/** Estilos que se repiten en botones y enlaces de todo el sitio. */
export const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Acción principal sobre fondo claro u oscuro: Donar. */
export const BUTTON_ACCENT =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-accent px-7 font-display text-lg font-semibold text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-strong active:scale-[0.97] disabled:cursor-progress disabled:opacity-80 " +
  FOCUS;

/** Acción principal del panel y acciones secundarias con peso. */
export const BUTTON_INK =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-ink px-5 font-medium text-on-ink transition-colors duration-150 hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60 " +
  FOCUS;

export const BUTTON_OUTLINE =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-ink/25 px-5 font-medium transition-colors duration-150 hover:border-ink hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60 " +
  FOCUS;

export const LINK =
  "inline-flex items-center gap-1 rounded-sm font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground " +
  FOCUS;

/** Ancho y márgenes laterales de las páginas. */
export const PAGE = "mx-auto w-full max-w-5xl px-4 sm:px-6";

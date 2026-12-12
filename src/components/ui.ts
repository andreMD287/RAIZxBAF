/** Estilos que se repiten en botones y enlaces de todo el sitio. */
export const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring";

const BUTTON =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-ink font-display font-bold disabled:cursor-not-allowed disabled:opacity-60 " +
  FOCUS;

/** Acción principal: Donar. */
export const BUTTON_ACCENT = `${BUTTON} pop min-h-13 bg-accent px-8 text-lg text-on-accent hover:bg-accent-strong`;
/** Donar, en el encabezado y dentro de tarjetas. */
export const BUTTON_ACCENT_SM = `${BUTTON} pop-sm min-h-11 bg-accent px-5 text-on-accent hover:bg-accent-strong`;

/** Acción principal del panel y acciones con peso. */
export const BUTTON_INK = `${BUTTON} pop-sm min-h-11 bg-ink px-5 text-on-ink [--pop-color:var(--color-palette-1)] hover:bg-primary`;

export const BUTTON_OUTLINE = `${BUTTON} pop-sm min-h-11 bg-card px-5 text-ink hover:bg-palette-2`;
/** Acción secundaria junto a un botón grande. */
export const BUTTON_OUTLINE_LG = `${BUTTON} pop min-h-13 bg-card px-7 text-lg text-ink hover:bg-palette-2`;

export const LINK =
  "inline-flex items-center gap-1 rounded-sm font-semibold text-primary underline decoration-2 underline-offset-4 transition-colors duration-150 hover:text-foreground " +
  FOCUS;

/** Ancho y márgenes laterales de las páginas. */
export const PAGE = "mx-auto w-full max-w-6xl px-4 sm:px-6";

/** Titulares: gruesos, apretados y grandes. */
export const H1 = "font-display font-extrabold tracking-[-0.035em] leading-[0.92] text-balance";
export const H2 =
  "font-display text-4xl font-extrabold tracking-[-0.03em] leading-[0.95] text-balance sm:text-6xl";

/** Tarjeta con borde y sombra dura. */
export const CARD = "rounded-3xl border-2 border-ink bg-card shadow-hard";

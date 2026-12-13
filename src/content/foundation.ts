/**
 * Lo que el sitio cuenta sobre la fundación. Para cambiar un texto del inicio
 * basta editar este archivo: ninguna pantalla lo tiene escrito por su cuenta.
 * Los datos salen del sitio oficial de la fundación (semillasdeamor.com.co).
 * No incluye nombres, fotos ni datos de niños, familias o personas del equipo.
 */
export const foundation = {
  name: "Fundación Semillas de Amor",
  /** El nombre con el que está registrada. */
  legalName: "Fundación Semillas de Amor La Calera",
  shortName: "Semillas de Amor",
  place: "La Calera, Cundinamarca",
  nit: "901.549.035",
  address: "Vereda Altamar, La Calera, Cundinamarca",
  phone: "312 454 1281",
  /** Conversación de WhatsApp con la fundación. */
  whatsapp: "https://wa.me/573124541281",
  website: "https://semillasdeamor.com.co",
  years: 8,
  headline: "En La Calera sembramos amor, curiosidad y futuro, niño a niño",
  summary:
    "Somos una entidad sin ánimo de lucro. Llevamos 8 años acompañando a niños y niñas de La Calera para que aprendan, jueguen y crezcan en un lugar seguro.",
  /** Las cifras que la fundación publica sobre su trabajo. */
  figures: [
    { value: "600+", label: "niños y niñas acompañados" },
    { value: "90", label: "familias en el programa" },
    { value: "5", label: "voluntarios activos" },
    { value: "8", label: "años sirviendo" },
  ],
  /** Lo que la fundación hace cada semana con los niños y niñas. */
  activities: [
    {
      title: "Acompañamiento emocional",
      detail:
        "Espacios seguros para decir lo que sienten y aprender a convivir, desde la primera infancia.",
    },
    {
      title: "Exploración y curiosidad",
      detail: "Talleres para todo el grupo donde se aprende probando, preguntando y jugando.",
    },
    {
      title: "Refuerzo escolar y lectura",
      detail:
        "Biblioteca abierta y acompañamiento de tareas de lunes a jueves, al ritmo de cada niño.",
    },
  ],
  /** En qué se convierte una donación, con los montos en pesos que usa la fundación. */
  impact: [
    {
      pesos: 50_000,
      detail: "Un mes completo de útiles y materiales de taller para un niño.",
    },
    {
      pesos: 150_000,
      detail: "Refrigerio y transporte de un niño durante todo un mes.",
    },
    {
      pesos: 400_000,
      detail: "Un taller completo de exploración para todo el grupo.",
    },
  ],
  /** Para qué sirven las donaciones. */
  goals: [
    "Llegar a más niños y niñas",
    "Mejorar los espacios donde aprenden y juegan",
    "Fortalecer al equipo que los acompaña",
    "Crear alianzas que sostengan el trabajo en el tiempo",
  ],
} as const;

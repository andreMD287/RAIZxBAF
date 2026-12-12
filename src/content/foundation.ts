/**
 * Lo que el sitio cuenta sobre la fundación. Para cambiar un texto del inicio
 * basta editar este archivo: ninguna pantalla lo tiene escrito por su cuenta.
 * No incluye nombres ni datos de niños, familias o personas del equipo.
 */
export const foundation = {
  name: "Fundación Semillas de Amor",
  shortName: "Semillas de Amor",
  place: "La Calera, Cundinamarca",
  since: 2021,
  children: 60,
  headline: "Cada día acompañamos a 60 niños y niñas de La Calera",
  summary:
    "Somos una fundación sin ánimo de lucro. Desde 2021 ofrecemos un lugar seguro para aprender, jugar y crecer.",
  /** Lo que la fundación hace con los niños y niñas, tal como lo describe ella. */
  activities: [
    {
      title: "Acompañamiento diario",
      detail: "Un espacio seguro y con adultos presentes todos los días.",
    },
    {
      title: "Actividades pedagógicas",
      detail: "Refuerzo de lo que aprenden y curiosidad por aprender más.",
    },
    {
      title: "Juegos y experiencias",
      detail: "Jugar también enseña: a compartir, a esperar el turno, a imaginar.",
    },
    {
      title: "Hábitos y autonomía",
      detail: "Rutinas que les ayudan a cuidarse y a valerse por sí mismos.",
    },
    {
      title: "Desarrollo de habilidades",
      detail: "Talleres para descubrir en qué son buenos y practicarlo.",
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

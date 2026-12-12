import type { CSSProperties } from "react";

/**
 * El brote del inicio. El tallo se dibuja y las cinco hojas, una por cada
 * color de la paleta, se abren en orden y quedan meciéndose.
 * Es decorativo: no aporta información que no esté en el texto.
 */
const LEAVES = [
  // Cada hoja: forma, color, origen del giro y posición en la secuencia.
  { d: "M200 388c-58 6-104-18-118-66 54-12 104 12 118 66Z", fill: "fill-palette-5", origin: "right bottom" },
  { d: "M204 318c52 10 100-8 120-52-50-18-102 0-120 52Z", fill: "fill-palette-2", origin: "left bottom" },
  { d: "M198 246c-50 2-88-24-96-68 48-6 90 18 96 68Z", fill: "fill-palette-3", origin: "right bottom" },
  { d: "M204 178c44 6 84-14 98-54-44-12-86 8-98 54Z", fill: "fill-palette-4", origin: "left bottom" },
  { d: "M200 112c-30-10-46-40-38-74 30 8 48 38 38 74Z", fill: "fill-palette-1", origin: "center bottom" },
  { d: "M202 112c32-8 50-36 44-72-32 6-50 36-44 72Z", fill: "fill-palette-1", origin: "center bottom" },
];

const SPARKS = [
  { cx: 62, cy: 96, r: 9, fill: "fill-palette-2" },
  { cx: 342, cy: 70, r: 7, fill: "fill-palette-5" },
  { cx: 356, cy: 214, r: 10, fill: "fill-palette-1" },
  { cx: 40, cy: 250, r: 6, fill: "fill-palette-3" },
  { cx: 318, cy: 372, r: 8, fill: "fill-palette-4" },
];

export function Sprout({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 480" aria-hidden="true" className={className}>
      {/* Tierra y semilla */}
      <ellipse cx="200" cy="446" rx="150" ry="22" className="fill-ink/10" />
      <path
        d="M132 440c0-34 30-56 68-56s68 22 68 56c-40 14-96 14-136 0Z"
        className="fill-ink"
      />

      {/* Tallo: se dibuja de abajo hacia arriba */}
      <path
        d="M200 400C200 330 188 300 198 240S212 160 200 108"
        pathLength={1}
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        className="sprout-stem stroke-ink"
      />

      {LEAVES.map((leaf, index) => (
        <path
          key={leaf.d}
          d={leaf.d}
          strokeWidth="5"
          strokeLinejoin="round"
          className={`sprout-leaf stroke-ink ${leaf.fill}`}
          style={{ "--i": index, "--origin": leaf.origin } as CSSProperties}
        />
      ))}

      {SPARKS.map((spark, index) => (
        <circle
          key={`${spark.cx}-${spark.cy}`}
          cx={spark.cx}
          cy={spark.cy}
          r={spark.r}
          strokeWidth="4"
          className={`sprout-spark stroke-ink ${spark.fill}`}
          style={{ "--i": index } as CSSProperties}
        />
      ))}
    </svg>
  );
}

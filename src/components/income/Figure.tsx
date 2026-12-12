import { CountUp } from "../motion/CountUp";

const whole = (n: number) => String(Math.round(n));

/**
 * Una cifra con su explicación, en su propia tarjeta. Si el valor es un
 * número, cuenta hasta él la primera vez que se ve. `strong` la destaca.
 */
export function Figure({
  label,
  value,
  unit,
  strong = false,
  color = "bg-card",
  className = "",
}: {
  label: string;
  /** Un monto (se muestra con decimales) o un texto ya formateado. */
  value: number | string;
  unit?: string;
  strong?: boolean;
  /** Clase de fondo de la paleta. */
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col justify-between gap-3 rounded-3xl border-2 border-ink ${color} ${strong ? "p-6 shadow-hard sm:p-8" : "p-5 shadow-hard-sm"} ${className}`}
    >
      <dt className={`font-semibold ${strong ? "text-lg" : ""}`}>{label}</dt>
      <dd
        className={`font-display leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums ${strong ? "text-6xl sm:text-8xl" : "text-4xl sm:text-5xl"}`}
      >
        {typeof value === "number" ? (
          <CountUp value={value} format={unit ? undefined : whole} />
        ) : (
          value
        )}
        {unit && (
          <span className={`ml-2 font-bold tracking-normal ${strong ? "text-2xl" : "text-lg"}`}>
            {unit}
          </span>
        )}
      </dd>
    </div>
  );
}

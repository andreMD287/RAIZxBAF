/** Una cifra con su explicación. `strong` la destaca sobre las demás. */
export function Figure({
  label,
  value,
  unit,
  strong = false,
}: {
  label: string;
  value: string;
  unit?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={`font-display leading-none font-semibold tabular-nums ${strong ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl"}`}
      >
        {value}
        {unit && <span className="ml-1.5 text-lg font-medium text-muted-foreground">{unit}</span>}
      </dd>
    </div>
  );
}

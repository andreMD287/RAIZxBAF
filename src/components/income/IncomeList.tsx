import { dateTime, money } from "@/lib/campaign/format";
import type { IncomeItem } from "@/lib/income/types";
import type { IncomeKind } from "@/lib/stellar/income";
import { ExternalIcon } from "../icons";
import { LINK } from "../ui";

/** Un color por origen, los mismos del medidor: comunidad en verdes, contrapartida en rosa. */
const KIND_MARK: Record<IncomeKind, string> = {
  campaign: "bg-palette-5",
  match: "bg-accent",
  need: "bg-palette-3",
  general: "bg-palette-4",
  other: "bg-palette-2",
};

export function incomeLabel(item: IncomeItem): string {
  if (item.kind === "match") return "Aporte de contrapartida";
  if (item.kind === "campaign") return `Donación a ${item.campaignTitle ?? "una campaña"}`;
  if (item.kind === "need") return `Donación para ${item.needTitle ?? "una necesidad"}`;
  if (item.kind === "general") return "Donación para donde más se necesite";
  return "Otro ingreso";
}

interface IncomeListProps {
  items: IncomeItem[];
  asset: string;
  /** Falso cuando todos los ingresos son de la misma persona y repetirla sobra. */
  showSender?: boolean;
  /** Qué decir cuando no hay ingresos. */
  empty: string;
}

/** Lista de ingresos con su comprobante. Sirve igual en un teléfono que en un escritorio. */
export function IncomeList({ items, asset, showSender = true, empty }: IncomeListProps) {
  if (items.length === 0) {
    return (
      <p className="rounded-3xl border-2 border-dashed border-ink p-6 text-lg">
        {empty}
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y-2 divide-ink overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-hard">
      {items.map((item) => (
        <li
          key={`${item.txHash}-${item.from}-${item.amount}`}
          className="flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-palette-4/50 sm:gap-4 sm:px-5"
        >
          <span
            aria-hidden="true"
            className={`size-5 shrink-0 rotate-12 rounded-md border-2 border-ink ${KIND_MARK[item.kind]}`}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-semibold">{incomeLabel(item)}</span>
            <span className="truncate text-sm text-muted-foreground">
              {dateTime(item.at)}
              {showSender && (
                <>
                  {" "}
                  de <span className="font-mono">{item.fromShort}</span>
                </>
              )}
            </span>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <span className="font-display text-xl leading-tight font-extrabold tabular-nums">
              {money(item.amount)} {asset}
            </span>
            <a className={`${LINK} text-sm`} href={item.txUrl} target="_blank" rel="noreferrer">
              Ver comprobante
              <ExternalIcon />
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

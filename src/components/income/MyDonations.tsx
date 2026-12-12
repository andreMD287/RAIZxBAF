"use client";

import { money } from "@/lib/campaign/format";
import { DonateButton } from "../site/DonateButton";
import { useSite } from "../site/SiteProvider";
import { BUTTON_INK, BUTTON_OUTLINE } from "../ui";
import { Figure } from "./Figure";
import { IncomeList } from "./IncomeList";
import { useIncome } from "./useIncome";

/** Las donaciones hechas desde la billetera conectada. No pide cuenta ni datos personales. */
export function MyDonations() {
  const { wallet, donationsMade } = useSite();
  const { state, refresh } = useIncome(donationsMade);

  if (!wallet.address) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl bg-muted p-6 sm:p-10">
        <p className="max-w-[52ch] text-lg">
          Conecta la billetera con la que donaste y aquí aparecen tus donaciones con su
          comprobante. No guardamos tu nombre ni tu correo: tu billetera es tu identificación.
        </p>
        <button
          type="button"
          onClick={wallet.connect}
          disabled={wallet.connecting}
          className={`${BUTTON_INK} min-h-12 px-6`}
        >
          {wallet.connecting ? "Abriendo tu billetera…" : "Conectar mi billetera"}
        </button>
      </div>
    );
  }

  if (state.kind === "loading") {
    return (
      <div role="status" className="h-64 animate-pulse rounded-3xl bg-muted">
        <span className="sr-only">Buscando tus donaciones en la red…</span>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
          {state.message}
        </p>
        <button type="button" onClick={refresh} className={BUTTON_INK}>
          Volver a intentar
        </button>
      </div>
    );
  }

  const { income } = state;
  const mine = income.items.filter((item) => item.from === wallet.address);
  const total = mine.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <div className="flex flex-wrap items-end justify-between gap-6 rounded-3xl bg-muted p-6 sm:p-10">
        <dl className="flex flex-wrap gap-x-12 gap-y-6">
          <Figure label="Has donado" value={money(total)} unit={income.asset} strong />
          <Figure label={mine.length === 1 ? "Donación" : "Donaciones"} value={String(mine.length)} />
        </dl>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-muted-foreground">
            Billetera <span className="font-mono text-foreground">{wallet.address.slice(0, 4)}…{wallet.address.slice(-4)}</span>
          </p>
          <button type="button" onClick={wallet.disconnect} className={BUTTON_OUTLINE}>
            Usar otra billetera
          </button>
        </div>
      </div>

      <IncomeList
        items={mine}
        asset={income.asset}
        showSender={false}
        empty="Esta billetera todavía no ha donado a la fundación."
      />
      <DonateButton className="self-start" />
    </div>
  );
}

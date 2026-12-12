"use client";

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
      <div className="flex flex-col items-start gap-5 rounded-[2.5rem] border-2 border-ink bg-palette-4 p-6 shadow-hard-lg sm:p-10">
        <p className="max-w-[52ch] text-lg sm:text-xl">
          Conecta la billetera con la que donaste y aquí aparecen tus donaciones con su
          comprobante. No guardamos tu nombre ni tu correo: tu billetera es tu identificación.
        </p>
        <button
          type="button"
          onClick={wallet.connect}
          disabled={wallet.connecting}
          className={BUTTON_INK}
        >
          {wallet.connecting ? "Abriendo tu billetera…" : "Conectar mi billetera"}
        </button>
      </div>
    );
  }

  if (state.kind === "loading") {
    return (
      <div role="status" className="h-64 animate-pulse rounded-[2.5rem] border-2 border-ink/20 bg-muted">
        <span className="sr-only">Buscando tus donaciones en la red…</span>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="font-display text-xl font-bold text-destructive">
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
      <div className="flex flex-col gap-5">
        <dl className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Figure label="Has donado" value={total} unit={income.asset} color="bg-palette-1" strong />
          <Figure label={mine.length === 1 ? "Donación" : "Donaciones"} value={mine.length} color="bg-palette-2" strong />
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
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

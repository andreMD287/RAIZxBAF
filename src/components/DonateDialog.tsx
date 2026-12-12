"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { shortAddress } from "@/lib/campaign/format";
import { signWithWallet } from "@/lib/wallet/kit";

export interface DonationReceipt {
  amount: number;
  txUrl: string;
}

export interface DonateDialogProps {
  open: boolean;
  /** Dirección de la billetera con la que se va a donar. */
  walletAddress: string;
  foundationName: string;
  asset: string;
  onClose: () => void;
  onChangeWallet: () => void;
  onDonated: (receipt: DonationReceipt) => void;
}

type Step = "form" | "preparing" | "signing" | "sending";

const SUGGESTED_AMOUNTS = ["5", "10", "25", "50"];
const AMOUNT_PATTERN = /^\d+(\.\d{1,7})?$/;

const STEP_LABEL: Record<Exclude<Step, "form">, string> = {
  preparing: "Preparando tu donación…",
  signing: "Confirma en tu billetera…",
  sending: "Enviando tu donación…",
};

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "No pudimos procesar la donación. Intenta de nuevo.");
  }
  return data as T;
}

export function DonateDialog(props: DonateDialogProps) {
  const { open, walletAddress, foundationName, asset, onClose, onChangeWallet, onDonated } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState("10");
  const [step, setStep] = useState<Step>("form");
  const [error, setError] = useState<string | null>(null);
  const amountId = useId();
  const errorId = useId();
  const busy = step !== "form";

  // El <dialog> nativo mueve el foco adentro, lo atrapa, cierra con Escape
  // y al cerrar lo devuelve al botón que lo abrió.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function donate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = amount.trim().replace(",", ".");
    if (!AMOUNT_PATTERN.test(value) || Number(value) <= 0) {
      setError("Escribe un monto mayor que cero, por ejemplo 10 o 2.5.");
      return;
    }
    setError(null);

    try {
      setStep("preparing");
      const { xdr } = await postJson<{ xdr: string }>("/api/donations/prepare", {
        donor: walletAddress,
        amount: value,
      });

      setStep("signing");
      let signedXdr: string;
      try {
        signedXdr = await signWithWallet(xdr, walletAddress);
      } catch {
        throw new Error("No se confirmó la donación en tu billetera. Puedes intentarlo de nuevo.");
      }

      setStep("sending");
      const receipt = await postJson<DonationReceipt>("/api/donations/submit", { signedXdr });
      onDonated(receipt);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos procesar la donación.");
    } finally {
      setStep("form");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // Mientras la donación está en curso no se cierra con Escape.
      onCancel={(event) => busy && event.preventDefault()}
      aria-labelledby={`${amountId}-title`}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl bg-card p-0 text-foreground shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={donate} className="flex flex-col" noValidate>
        <header className="flex flex-col gap-1 bg-palette-4 px-6 pt-6 pb-5">
          <h2
            id={`${amountId}-title`}
            className="font-display text-2xl leading-tight font-semibold text-balance"
          >
            Donar a {foundationName}
          </h2>
          <p>Tu donación llega directo a la cuenta de la fundación y suma para la meta.</p>
        </header>

        <div className="flex flex-col gap-5 p-6">
          <fieldset className="flex flex-col gap-4" disabled={busy}>
            <legend className="sr-only">Monto de la donación</legend>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={amountId} className="font-medium">
                ¿Cuánto quieres donar?
              </label>
              <div className="flex items-baseline gap-2 rounded-2xl border-2 border-border bg-card px-4 transition-colors duration-150 focus-within:border-primary has-aria-invalid:border-destructive">
                <input
                  id={amountId}
                  name="amount"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="min-h-16 w-full min-w-0 bg-transparent font-display text-4xl font-semibold tabular-nums outline-none"
                />
                <span className="font-display text-xl font-semibold text-muted-foreground">
                  {asset}
                </span>
              </div>
              {error && (
                <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {SUGGESTED_AMOUNTS.map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => {
                    setAmount(suggested);
                    setError(null);
                  }}
                  aria-pressed={amount === suggested}
                  aria-label={`${suggested} ${asset}`}
                  className={`min-h-11 cursor-pointer rounded-full border-2 border-border bg-card font-display font-semibold tabular-nums transition-colors duration-150 hover:border-primary aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink ${FOCUS}`}
                >
                  {suggested}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-2xl bg-muted py-1 pr-1 pl-4 text-sm">
            <span>
              Donas desde <span className="font-mono">{shortAddress(walletAddress)}</span>
            </span>
            <button
              type="button"
              onClick={onChangeWallet}
              disabled={busy}
              className={`min-h-11 cursor-pointer rounded-full px-3 font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
            >
              Usar otra billetera
            </button>
          </div>

          <p className="text-sm text-muted-foreground">
            Esta campaña corre en la red de pruebas de Stellar: se usa dinero de prueba, no dinero
            real.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={`min-h-12 cursor-pointer rounded-full px-5 font-medium transition-colors duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`min-h-12 cursor-pointer rounded-full bg-accent px-7 font-display text-lg font-semibold text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-strong active:scale-[0.97] disabled:cursor-progress disabled:opacity-80 ${FOCUS}`}
            >
              <span aria-live="polite">{busy ? STEP_LABEL[step] : "Donar"}</span>
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

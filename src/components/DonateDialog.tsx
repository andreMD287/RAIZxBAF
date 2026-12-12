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
  signing: "Revisa y confirma en tu billetera…",
  sending: "Enviando tu donación…",
};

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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-0 text-foreground shadow-xl backdrop:bg-foreground/50"
    >
      <form onSubmit={donate} className="flex flex-col gap-5 p-6" noValidate>
        <header className="flex flex-col gap-1">
          <h2 id={`${amountId}-title`} className="text-xl font-semibold">
            Donar a {foundationName}
          </h2>
          <p className="text-sm text-muted-foreground">
            Tu donación llega directo a la cuenta de la fundación y suma para la meta.
          </p>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
          <span>
            Billetera: <span className="font-mono">{shortAddress(walletAddress)}</span>
          </span>
          <button
            type="button"
            onClick={onChangeWallet}
            disabled={busy}
            className="min-h-11 cursor-pointer rounded-md px-2 font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            Usar otra
          </button>
        </div>

        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="sr-only">Monto de la donación</legend>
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
                className="min-h-11 cursor-pointer rounded-lg border border-border bg-card font-medium transition-colors duration-150 hover:border-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary"
              >
                {suggested}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={amountId} className="text-sm font-medium">
              Monto en {asset}
            </label>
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
              className="min-h-11 rounded-lg border border-border bg-card px-3 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive"
            />
            {error && (
              <p id={errorId} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        </fieldset>

        <p className="text-sm text-muted-foreground">
          Esta campaña corre en la red de pruebas de Stellar: se usa dinero de prueba, no dinero
          real.
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 cursor-pointer rounded-lg border border-border px-4 font-medium transition-colors duration-150 hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 cursor-pointer rounded-lg bg-accent px-5 font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-progress disabled:opacity-80"
          >
            <span aria-live="polite">{busy ? STEP_LABEL[step] : "Donar ahora"}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}

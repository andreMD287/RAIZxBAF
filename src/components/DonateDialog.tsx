"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { shortAddress } from "@/lib/campaign/format";
import { signWithWallet } from "@/lib/wallet/kit";
import { BUTTON_ACCENT, FOCUS } from "./ui";

export interface DonationReceipt {
  amount: number;
  txUrl: string;
  /** A qué fue la donación, tal como lo confirmó el servidor. */
  destination?: { kind: string; id: string; title: string };
}

/** Algo a lo que se puede donar: una necesidad, una campaña o "donde más se necesite". */
export interface DonationTarget {
  id: string;
  title: string;
  description: string;
  /** Una nota corta que la distingue, por ejemplo "Vale el doble". */
  badge?: string;
}

export interface DonateDialogProps {
  open: boolean;
  /** Dirección de la billetera con la que se va a donar. */
  walletAddress: string;
  foundationName: string;
  asset: string;
  /** Entre qué se puede elegir. Siempre hay al menos una opción. */
  targets: DonationTarget[];
  /** La opción que llega marcada. */
  initialTarget: string;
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
  const {
    open,
    walletAddress,
    foundationName,
    asset,
    targets,
    initialTarget,
    onClose,
    onChangeWallet,
    onDonated,
  } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState("10");
  const [chosen, setChosen] = useState(initialTarget);
  const [step, setStep] = useState<Step>("form");
  const [error, setError] = useState<string | null>(null);
  const amountId = useId();
  const errorId = useId();
  const busy = step !== "form";
  // Si lo elegido deja de estar disponible mientras el diálogo está abierto, vuelve a la primera opción.
  const target = targets.find((item) => item.id === chosen) ?? targets[0];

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
        destination: target.id,
      });

      setStep("signing");
      let signedXdr: string;
      try {
        signedXdr = await signWithWallet(xdr, walletAddress);
      } catch {
        throw new Error("No se confirmó la donación en tu billetera. Puedes intentarlo de nuevo.");
      }

      setStep("sending");
      const receipt = await postJson<DonationReceipt>("/api/donations/submit", {
        signedXdr,
        destination: target.id,
      });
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
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-[2rem] border-2 border-ink bg-card p-0 text-foreground shadow-[8px_8px_0_var(--color-palette-1)] backdrop:bg-ink/70"
    >
      <form onSubmit={donate} className="flex flex-col" noValidate>
        <header className="flex flex-col gap-1 border-b-2 border-ink bg-palette-2 px-6 pt-6 pb-5">
          <h2
            id={`${amountId}-title`}
            className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] text-balance"
          >
            Donar a {foundationName}
          </h2>
          <p>Tu donación llega directo a la cuenta de la fundación.</p>
        </header>

        <div className="flex flex-col gap-6 p-6">
          <fieldset className="flex flex-col gap-2.5" disabled={busy}>
            <legend className="mb-2.5 font-display text-lg font-bold">¿Para qué es tu donación?</legend>
            {targets.map((item) => {
              const selected = item.id === target.id;
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-ink px-4 py-3 transition-[background-color,box-shadow,transform] duration-150 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${selected ? "-translate-x-0.5 -translate-y-0.5 bg-palette-4 shadow-hard-sm" : "bg-card hover:bg-muted"}`}
                >
                  <input
                    type="radio"
                    name="destination"
                    value={item.id}
                    checked={selected}
                    onChange={() => {
                      setChosen(item.id);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-ink ${selected ? "bg-ink" : "bg-card"}`}
                  >
                    {selected && <span className="size-2 rounded-full bg-palette-2" />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-lg leading-tight font-bold">
                      {item.title}
                      {item.badge && (
                        <span className="-rotate-2 rounded-md border-2 border-ink bg-palette-1 px-1.5 py-0.5 text-xs font-bold">
                          {item.badge}
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-muted-foreground">{item.description}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>

          <fieldset className="flex flex-col gap-3" disabled={busy}>
            <legend className="sr-only">Monto de la donación</legend>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={amountId} className="font-display text-lg font-bold">
                ¿Cuánto quieres donar?
              </label>
              <div className="flex items-baseline gap-2 rounded-2xl border-2 border-ink bg-card px-4 transition-shadow duration-150 focus-within:shadow-hard-sm has-aria-invalid:border-destructive">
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
                  className="min-h-16 w-full min-w-0 bg-transparent font-display text-5xl font-extrabold tracking-[-0.04em] tabular-nums outline-none"
                />
                <span className="font-display text-xl font-bold">{asset}</span>
              </div>
              {error && (
                <p id={errorId} role="alert" className="text-sm font-semibold text-destructive">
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
                  className={`min-h-11 cursor-pointer rounded-full border-2 border-ink bg-card font-display font-bold tabular-nums transition-colors duration-150 hover:bg-palette-2 aria-pressed:bg-ink aria-pressed:text-on-ink ${FOCUS}`}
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
              className={`min-h-11 cursor-pointer rounded-full px-3 font-semibold text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
            >
              Usar otra billetera
            </button>
          </div>

          <p className="text-sm text-muted-foreground">
            Este sitio corre en la red de pruebas de Stellar: se usa dinero de prueba, no dinero
            real.
          </p>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={`min-h-12 cursor-pointer rounded-full px-5 font-semibold transition-colors duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
            >
              Cancelar
            </button>
            <button type="submit" disabled={busy} className={`${BUTTON_ACCENT} disabled:cursor-progress`}>
              <span aria-live="polite">{busy ? STEP_LABEL[step] : "Donar"}</span>
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

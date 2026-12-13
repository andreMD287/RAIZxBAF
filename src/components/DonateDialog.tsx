"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { money, shortAddress } from "@/lib/campaign/format";
import { approxCop, formatCop } from "@/lib/rates/cop";
import { signWithWallet } from "@/lib/wallet/kit";
import { BUTTON_ACCENT, BUTTON_OUTLINE, FOCUS, LINK } from "./ui";
import { useCopRate } from "./useCopRate";
import { useWalletStatus } from "./wallet/useWalletStatus";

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
  /** Dirección de la billetera con la que se va a donar; null si todavía no hay ninguna conectada. */
  walletAddress: string | null;
  /** Verdadero mientras la persona elige su billetera. */
  connecting: boolean;
  foundationName: string;
  asset: string;
  /** Entre qué se puede elegir. Siempre hay al menos una opción. */
  targets: DonationTarget[];
  /** La opción que llega marcada. */
  initialTarget: string;
  /** El monto con el que abre, si quien lo abrió ya eligió uno. */
  initialAmount?: number;
  onClose: () => void;
  /** Abre el selector de billeteras; el diálogo se esconde mientras tanto. */
  onConnect: () => void;
  onChangeWallet: () => void;
  /** La donación ya quedó en la red: hay que volver a leer los montos. */
  onDonated: (receipt: DonationReceipt) => void;
}

type Step = "form" | "preparing" | "signing" | "sending";

const SUGGESTED_AMOUNTS = ["5", "10", "25", "50"];
/** Montos con máximo dos decimales, como el dinero de todos los días. */
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const MIN_AMOUNT = 1;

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
    connecting,
    foundationName,
    asset,
    targets,
    initialTarget,
    initialAmount,
    onClose,
    onConnect,
    onChangeWallet,
    onDonated,
  } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState(initialAmount ? String(initialAmount) : "10");
  const [chosen, setChosen] = useState(initialTarget);
  const [step, setStep] = useState<Step>("form");
  /** El monto está mal escrito: se dice junto al campo. */
  const [amountError, setAmountError] = useState<string | null>(null);
  /** Algo más impidió la donación: se dice junto al botón. */
  const [error, setError] = useState<string | null>(null);
  /** La donación ya hecha: el diálogo pasa a dar las gracias. */
  const [receipt, setReceipt] = useState<DonationReceipt | null>(null);
  const status = useWalletStatus(walletAddress, open && !receipt);
  /** Quien dona piensa en pesos: se muestra el equivalente aproximado del monto. */
  const copRate = useCopRate();
  const amountId = useId();
  const errorId = useId();
  const busy = step !== "form";
  // Si lo elegido deja de estar disponible mientras el diálogo está abierto, vuelve a la primera opción.
  const target = targets.find((item) => item.id === chosen) ?? targets[0];
  const typed = Number(amount.trim().replace(",", "."));
  /** La billetera existe pero aún no puede enviar USDC: no tiene sentido dejarla intentar. */
  const notReady = status !== null && status.state !== "ready";
  const short = status?.state === "ready" && Number.isFinite(typed) && typed > status.usdc;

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
    if (!walletAddress) {
      onConnect();
      return;
    }
    const value = amount.trim().replace(",", ".");
    if (!AMOUNT_PATTERN.test(value) || Number(value) < MIN_AMOUNT) {
      setAmountError(`Escribe un monto de ${MIN_AMOUNT} ${asset} o más, con máximo dos decimales. Por ejemplo 10 o 2,50.`);
      return;
    }
    if (short && status?.state === "ready") {
      setAmountError(`Tu billetera tiene ${money(status.usdc)} ${asset}. Baja el monto o agrega saldo.`);
      return;
    }
    setAmountError(null);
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
        throw new Error(
          "No se confirmó la donación en tu billetera. Si no la cancelaste tú, revisa que esté desbloqueada y en la misma cuenta, y vuelve a intentar.",
        );
      }

      setStep("sending");
      const done = await postJson<DonationReceipt>("/api/donations/submit", {
        signedXdr,
        destination: target.id,
      });
      setReceipt(done);
      onDonated(done);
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
      {receipt ? (
        <div className="flex flex-col">
          <header className="flex flex-col gap-2 border-b-2 border-ink bg-palette-4 px-6 pt-6 pb-5">
            <h2
              id={`${amountId}-title`}
              className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] text-balance"
            >
              Gracias por tu donación
            </h2>
            <p role="status" className="text-lg">
              Tus{" "}
              <span className="font-semibold tabular-nums">
                {money(receipt.amount)} {asset}
              </span>{" "}
              ya están en la cuenta de {foundationName}
              {receipt.destination?.title ? `, para «${receipt.destination.title}»` : ""}.
            </p>
          </header>
          <div className="flex flex-col gap-5 p-6">
            <p>
              Tu donación quedó registrada y cualquiera la puede comprobar. La encuentras cuando
              quieras en Mis donaciones, y suma desde ya en Transparencia.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a href={receipt.txUrl} target="_blank" rel="noopener noreferrer" className={BUTTON_OUTLINE}>
                Ver el comprobante
                <span className="sr-only"> (abre en otra pestaña)</span>
              </a>
              <Link href="/mis-donaciones" onClick={onClose} className={BUTTON_OUTLINE}>
                Ir a mis donaciones
              </Link>
              <button
                type="button"
                onClick={onClose}
                className={`min-h-11 cursor-pointer rounded-full px-5 font-semibold transition-colors duration-150 hover:bg-muted sm:ml-auto ${FOCUS}`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      ) : (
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
                    setAmountError(null);
                  }}
                  aria-invalid={amountError ? true : undefined}
                  aria-describedby={amountError ? errorId : undefined}
                  className="min-h-16 w-full min-w-0 bg-transparent font-display text-5xl font-extrabold tracking-[-0.04em] tabular-nums outline-none"
                />
                <span className="font-display text-xl font-bold">{asset}</span>
              </div>
              {amountError && (
                <p id={errorId} role="alert" className="text-sm font-semibold text-destructive">
                  {amountError}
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
                    setAmountError(null);
                  }}
                  aria-pressed={amount === suggested}
                  aria-label={`${suggested} ${asset}`}
                  className={`min-h-11 cursor-pointer rounded-full border-2 border-ink bg-card font-display font-bold tabular-nums transition-colors duration-150 hover:bg-palette-2 aria-pressed:bg-ink aria-pressed:text-on-ink ${FOCUS}`}
                >
                  {suggested}
                </button>
              ))}
            </div>
            {copRate !== null && Number.isFinite(typed) && typed > 0 && (
              <p className="text-sm text-muted-foreground">
                Son cerca de{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCop(approxCop(typed, copRate))}
                </span>{" "}
                pesos colombianos, con la TRM de hoy.
              </p>
            )}
          </fieldset>

          {walletAddress ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-2xl bg-muted py-1 pr-1 pl-4 text-sm">
                <span>
                  Donas desde <span className="font-mono">{shortAddress(walletAddress)}</span>
                  {status?.state === "ready" && (
                    <>
                      {" "}
                      · tienes{" "}
                      <span className="font-semibold tabular-nums">
                        {money(status.usdc)} {asset}
                      </span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={onChangeWallet}
                  disabled={busy || connecting}
                  className={`min-h-11 cursor-pointer rounded-full px-3 font-semibold text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
                >
                  Usar otra billetera
                </button>
              </div>
              {notReady && (
                <p role="status" className="rounded-2xl border-2 border-ink bg-palette-2 px-4 py-3">
                  {status?.state === "no_account"
                    ? "Esta billetera es nueva y todavía no está lista para donar."
                    : `Esta billetera todavía no tiene ${asset} activado.`}{" "}
                  <Link href="/como-donar" onClick={onClose} className={LINK}>
                    Mira cómo prepararla
                  </Link>
                </p>
              )}
            </div>
          ) : (
            <p className="rounded-2xl bg-muted px-4 py-3">
              Donas desde una billetera de Stellar con {asset}. ¿No tienes una?{" "}
              <Link href="/como-donar" onClick={onClose} className={LINK}>
                Mira cómo donar, paso a paso
              </Link>
            </p>
          )}

          <p className="text-sm text-muted-foreground">
            Versión piloto: esta donación usa {asset} de prueba, no dinero real.
          </p>

          {error && (
            <p role="alert" className="rounded-xl border-2 border-destructive px-4 py-3 font-semibold text-destructive">
              {error}{" "}
              {error.includes("Cómo donar") && (
                <Link href="/como-donar" onClick={onClose} className={LINK}>
                  Abrir «Cómo donar»
                </Link>
              )}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={`min-h-12 cursor-pointer rounded-full px-5 font-semibold transition-colors duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
            >
              Cancelar
            </button>
            {walletAddress ? (
              <button
                type="submit"
                disabled={busy || notReady}
                className={`${BUTTON_ACCENT} ${busy ? "disabled:cursor-progress" : ""}`}
              >
                <span aria-live="polite">{busy ? STEP_LABEL[step] : `Donar ${Number.isFinite(typed) && typed > 0 ? `${money(typed)} ${asset}` : ""}`.trim()}</span>
              </button>
            ) : (
              <button type="button" onClick={onConnect} disabled={connecting} className={BUTTON_ACCENT}>
                {connecting ? "Abriendo tu billetera…" : "Conectar mi billetera"}
              </button>
            )}
          </div>
        </div>
      </form>
      )}
    </dialog>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { shortAddress } from "@/lib/campaign/format";
import { signWithWallet } from "@/lib/wallet/kit";
import { BUTTON_INK, BUTTON_OUTLINE, PAGE } from "../ui";
import { useWallet } from "../wallet/useWallet";

type Step = "idle" | "connecting" | "signing" | "opening";

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "No pudimos iniciar la sesión.");
  return data as T;
}

/**
 * Entrada al panel. No hay usuario ni contraseña: la fundación prueba quién es
 * firmando con la billetera donde recibe las donaciones. `foundationAddress`
 * es pública y se muestra para que no haya duda de cuál billetera usar.
 */
export function SignIn({
  foundationAddress,
  ready = true,
}: {
  foundationAddress: string | null;
  /** Falso si al servidor le faltan las llaves para abrir sesiones. */
  ready?: boolean;
}) {
  const router = useRouter();
  const wallet = useWallet();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const busy = step !== "idle";
  const wrongWallet =
    wallet.address !== null && foundationAddress !== null && wallet.address !== foundationAddress;

  async function signIn() {
    setError(null);
    try {
      setStep("connecting");
      const address = wallet.address ?? (await wallet.connect());
      if (!address) return;
      // Con otra billetera no hay nada que firmar: se avisa en pantalla.
      if (foundationAddress && address !== foundationAddress) return;

      const { xdr } = await postJson<{ xdr: string }>("/api/fundacion/reto", { address });
      setStep("signing");
      let signed: string;
      try {
        signed = await signWithWallet(xdr, address);
      } catch {
        throw new Error("No se firmó el inicio de sesión. Vuelve a intentar cuando quieras.");
      }

      setStep("opening");
      await postJson("/api/fundacion/sesion", { xdr: signed });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No pudimos iniciar la sesión.");
    } finally {
      setStep("idle");
    }
  }

  async function useAnotherWallet() {
    setError(null);
    await wallet.disconnect();
    await wallet.connect();
  }

  async function copyAddress() {
    if (!foundationAddress) return;
    try {
      await navigator.clipboard.writeText(foundationAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("No se pudo copiar la dirección.");
    }
  }

  const label =
    step === "connecting"
      ? "Abriendo tu billetera…"
      : step === "signing"
        ? "Firma en tu billetera…"
        : step === "opening"
          ? "Abriendo el panel…"
          : wallet.address
            ? "Firmar y entrar"
            : "Conectar la billetera";

  return (
    <main className={`${PAGE} grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_26rem] lg:items-start lg:gap-16`}>
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-5xl leading-[0.92] font-extrabold tracking-[-0.035em] text-balance sm:text-7xl">
          Entra al panel de tu fundación
        </h1>
        <p className="max-w-[46ch] text-lg sm:text-xl">
          Mira lo que ha llegado, publica para qué necesitas donaciones y maneja tus campañas con
          contrapartida.
        </p>
        <ol className="flex max-w-[46ch] flex-col gap-3">
          {[
            "Ten abierta tu billetera de Stellar en la red de pruebas. En la lista, Freighter aparece como «Freighter (Varial)».",
            "Elige la cuenta donde la fundación recibe las donaciones.",
            "Firma el mensaje de entrada. No mueve dinero ni cobra comisión.",
          ].map((text, index) => (
            <li key={text} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-palette-2 font-display text-sm font-extrabold"
              >
                {index + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col items-start gap-5 rounded-[2rem] border-2 border-ink bg-card p-6 shadow-hard-lg sm:p-8">
        {foundationAddress && (
          <div className="flex w-full flex-col gap-1.5">
            <p className="font-semibold">Billetera de la fundación</p>
            <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-ink bg-palette-4 px-3.5 py-2">
              <span className="font-mono text-lg" title={foundationAddress}>
                {shortAddress(foundationAddress)}
              </span>
              <button
                type="button"
                onClick={copyAddress}
                className="min-h-11 cursor-pointer rounded-sm px-1 font-semibold underline decoration-2 underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring"
              >
                {copied ? "Copiada" : "Copiar completa"}
              </button>
            </div>
            <p className="text-sm text-muted-foreground">Solo esta billetera puede entrar.</p>
          </div>
        )}

        {!ready ? (
          <p role="alert" className="rounded-xl border-2 border-ink bg-palette-2 p-4">
            <span className="font-semibold">El panel todavía no se puede abrir en este sitio.</span>{" "}
            Faltan las llaves del servidor; se configuran una sola vez donde está publicado.
          </p>
        ) : wrongWallet ? (
          <div role="alert" className="flex flex-col gap-3 rounded-xl border-2 border-destructive p-4">
            <p className="font-semibold text-destructive">
              Tienes conectada otra billetera ({shortAddress(wallet.address!)}).
            </p>
            <p>Cambia a la cuenta de la fundación en tu billetera y vuelve a conectar.</p>
            <button type="button" onClick={useAnotherWallet} disabled={busy} className={BUTTON_INK}>
              Conectar otra billetera
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={signIn} disabled={busy} className={BUTTON_INK}>
              {label}
            </button>
            {wallet.address && !busy && (
              <button type="button" onClick={useAnotherWallet} className={BUTTON_OUTLINE}>
                Usar otra billetera
              </button>
            )}
          </div>
        )}

        {wallet.address && !wrongWallet && (
          <p className="text-muted-foreground">
            Conectada: <span className="font-mono text-foreground">{shortAddress(wallet.address)}</span>
          </p>
        )}
        {error && (
          <p role="alert" className="font-semibold text-destructive">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

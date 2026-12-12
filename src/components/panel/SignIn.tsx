"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signWithWallet } from "@/lib/wallet/kit";
import { BUTTON_INK, BUTTON_OUTLINE, PAGE } from "../ui";
import { useWallet } from "../wallet/useWallet";

type Step = "idle" | "connecting" | "signing" | "opening";

const STEP_TEXT: Record<Step, string> = {
  idle: "Entrar con la billetera de la fundación",
  connecting: "Abriendo tu billetera…",
  signing: "Firma en tu billetera…",
  opening: "Abriendo el panel…",
};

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

/** Entrada al panel. La fundación prueba quién es firmando con su billetera. */
export function SignIn() {
  const router = useRouter();
  const wallet = useWallet();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);
    try {
      setStep("connecting");
      const address = wallet.address ?? (await wallet.connect());
      if (!address) return;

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

  const busy = step !== "idle";
  return (
    <main className={`${PAGE} flex flex-col gap-8 py-12 sm:py-20`}>
      <div className="flex max-w-[40rem] flex-col gap-5">
        <h1 className="font-display text-5xl leading-[0.98] font-semibold tracking-tight text-balance sm:text-6xl">
          Panel de la fundación
        </h1>
        <p className="text-lg text-muted-foreground sm:text-xl">
          Aquí ves las donaciones que llegan, descargas el reporte y pides la entrega del aporte
          de contrapartida cuando se cumple la meta.
        </p>
      </div>

      <div className="flex max-w-[40rem] flex-col items-start gap-4 rounded-3xl bg-muted p-6 sm:p-8">
        <p className="text-lg">
          Para entrar, firma con la billetera donde la fundación recibe las donaciones. No hay
          contraseña: la firma prueba que la billetera es tuya y no mueve dinero.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={signIn}
            disabled={busy}
            className={`${BUTTON_INK} min-h-12 px-6`}
          >
            {STEP_TEXT[step]}
          </button>
          {wallet.address && !busy && (
            <button type="button" onClick={useAnotherWallet} className={`${BUTTON_OUTLINE} min-h-12`}>
              Usar otra billetera
            </button>
          )}
        </div>
        {wallet.address && (
          <p className="text-muted-foreground">
            Billetera conectada:{" "}
            <span className="font-mono text-foreground">
              {wallet.address.slice(0, 4)}…{wallet.address.slice(-4)}
            </span>
          </p>
        )}
        {error && (
          <p role="alert" className="font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

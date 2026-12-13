"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { foundation } from "@/content/foundation";
import { shortAddress } from "@/lib/campaign/format";
import { signWithWallet } from "@/lib/wallet/kit";
import { BUTTON_INK, LINK, PAGE } from "../ui";
import { useWallet } from "../wallet/useWallet";

type Step = "idle" | "connecting" | "signing" | "opening";

const STEP_TEXT: Record<Step, string> = {
  idle: "Entrar con mi billetera",
  connecting: "Abriendo tu billetera…",
  signing: "Confirma en tu billetera…",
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

/**
 * Inicio de sesión del equipo. No hay usuario ni contraseña: se entra
 * confirmando con la billetera de la organización. La pantalla no dice cuál
 * es esa billetera; si se conecta otra, solo se avisa que no tiene acceso.
 */
export function SignIn({ available = true }: { available?: boolean }) {
  const router = useRouter();
  const wallet = useWallet();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const busy = step !== "idle";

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
        throw new Error("No se confirmó el inicio de sesión. Vuelve a intentar cuando quieras.");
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

  return (
    <main className={`${PAGE} flex flex-col items-center py-12 sm:py-20`}>
      <div className="flex w-full max-w-md flex-col gap-6 rounded-[2rem] border-2 border-ink bg-card p-6 shadow-hard-lg sm:p-9">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.035em] sm:text-5xl">
            Inicia sesión
          </h1>
          <p className="text-lg">Panel de {foundation.name}</p>
        </div>

        {available ? (
          <>
            <p className="text-muted-foreground">
              Entra con la billetera de tu organización. Solo confirmas que eres tú: no se mueve
              dinero ni se cobra nada.
            </p>
            <button type="button" onClick={signIn} disabled={busy} className={`${BUTTON_INK} w-full`}>
              <span aria-live="polite">{STEP_TEXT[step]}</span>
            </button>
            {wallet.address && !busy && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
                <span>
                  Conectada: <span className="font-mono text-foreground">{shortAddress(wallet.address)}</span>
                </span>
                <button
                  type="button"
                  onClick={useAnotherWallet}
                  className={`${LINK} min-h-11 cursor-pointer`}
                >
                  Usar otra
                </button>
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl border-2 border-destructive px-4 py-3 font-semibold text-destructive">
                {error}
              </p>
            )}
          </>
        ) : (
          <p role="alert" className="rounded-xl border-2 border-ink bg-palette-2 px-4 py-3">
            El panel no está disponible en este momento. Vuelve a intentarlo más tarde.
          </p>
        )}
      </div>
      <p className="mt-6 max-w-md text-center text-muted-foreground">
        Este acceso es solo para el equipo de la fundación. Si quieres donar, no necesitas iniciar
        sesión.
      </p>
    </main>
  );
}

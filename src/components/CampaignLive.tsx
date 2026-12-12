"use client";

import { useCallback, useEffect, useState } from "react";
import { sileo } from "sileo";
import type { Campaign } from "@/lib/campaign/types";
import { CampaignPage } from "./CampaignPage";
import { DonateDialog, type DonationReceipt } from "./DonateDialog";
import { useWallet } from "./wallet/useWallet";

/** Cada cuánto se vuelve a leer la campaña para que el avance se vea en vivo. */
const REFRESH_MS = 8000;
/** La red tarda unos segundos en mostrar un pago recién hecho. */
const AFTER_DONATION_MS = 4000;

type State =
  | { kind: "loading" }
  | { kind: "ready"; campaign: Campaign }
  | { kind: "error"; message: string };

async function fetchCampaign(): Promise<State> {
  try {
    const response = await fetch("/api/campaign", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) {
      return { kind: "error", message: body.error ?? "No se pudo leer la campaña" };
    }
    return { kind: "ready", campaign: body as Campaign };
  } catch {
    return { kind: "error", message: "No se pudo leer la campaña" };
  }
}

export function CampaignLive() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [donating, setDonating] = useState(false);
  const wallet = useWallet();

  const refresh = useCallback(async () => {
    const next = await fetchCampaign();
    // Un fallo momentáneo no debe borrar lo que ya se muestra.
    setState((current) => (next.kind === "error" && current.kind === "ready" ? current : next));
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  // El selector de billeteras se abre antes que el diálogo: un diálogo modal
  // dejaría inactivo todo lo demás, incluido el selector.
  async function startDonation() {
    const address = wallet.address ?? (await wallet.connect());
    if (address) setDonating(true);
  }

  async function changeWallet() {
    setDonating(false);
    await wallet.disconnect();
    if (await wallet.connect()) setDonating(true);
  }

  function donationCompleted(receipt: DonationReceipt) {
    setDonating(false);
    sileo.action({
      title: "Donación recibida",
      description: `Gracias. Tus ${receipt.amount} USDC ya suman para la meta.`,
      duration: 10000,
      button: {
        title: "Ver comprobante",
        onClick: () => window.open(receipt.txUrl, "_blank", "noopener,noreferrer"),
      },
    });
    setTimeout(refresh, AFTER_DONATION_MS);
  }

  if (state.kind === "loading") {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <p role="status" className="font-display text-xl font-semibold">
          Leyendo la campaña en la red…
        </p>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-3xl bg-muted" />
      </main>
    );
  }
  if (state.kind === "error") {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col items-start gap-4 px-4 py-8 sm:px-6 sm:py-12">
        <p role="alert" className="font-display text-xl font-semibold text-destructive">
          {state.message}
        </p>
        <button
          type="button"
          onClick={refresh}
          className="min-h-11 cursor-pointer rounded-full bg-ink px-5 font-medium text-on-ink transition-colors duration-150 hover:bg-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Volver a intentar
        </button>
      </main>
    );
  }

  const { campaign } = state;
  return (
    <>
      <CampaignPage
        campaign={campaign}
        onDonate={startDonation}
        donateBusy={wallet.connecting}
      />
      {wallet.address && (
        <DonateDialog
          open={donating}
          walletAddress={wallet.address}
          foundationName={campaign.foundationName}
          asset={campaign.asset}
          onClose={() => setDonating(false)}
          onChangeWallet={changeWallet}
          onDonated={donationCompleted}
        />
      )}
    </>
  );
}

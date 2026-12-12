"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";
import type { Campaign } from "@/lib/campaign/types";
import { DonateDialog, type DonationReceipt } from "../DonateDialog";
import { useWallet, type Wallet } from "../wallet/useWallet";

/**
 * Lo que comparten todas las páginas públicas: la billetera conectada,
 * la campaña leída de la red y el diálogo para donar. Así el botón "Donar"
 * funciona igual en el encabezado, en el inicio y en la campaña.
 */

/** Cada cuánto se vuelve a leer la campaña para que el avance se vea en vivo. */
const REFRESH_MS = 8000;
/** La red tarda unos segundos en mostrar un pago recién hecho. */
const AFTER_DONATION_MS = 4000;

export type CampaignState =
  | { kind: "loading" }
  | { kind: "ready"; campaign: Campaign }
  | { kind: "error"; message: string };

interface Site {
  wallet: Wallet;
  state: CampaignState;
  /** Vuelve a leer la campaña de la red. */
  refresh: () => Promise<void>;
  /** Abre el selector de billeteras si hace falta y luego el diálogo para donar. */
  donate: () => Promise<void>;
  /** Verdadero mientras se abre el selector de billeteras. */
  donateBusy: boolean;
  /** Cuántas donaciones se han hecho en esta visita; cambia para avisar a las listas. */
  donationsMade: number;
}

const SiteContext = createContext<Site | null>(null);

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite se usa dentro de SiteProvider");
  return site;
}

async function fetchCampaign(): Promise<CampaignState> {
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

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CampaignState>({ kind: "loading" });
  const [donating, setDonating] = useState(false);
  const [donationsMade, setDonationsMade] = useState(0);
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

  const { address, connect, disconnect } = wallet;

  // El selector de billeteras se abre antes que el diálogo: un diálogo modal
  // dejaría inactivo todo lo demás, incluido el selector.
  const donate = useCallback(async () => {
    const connected = address ?? (await connect());
    if (connected) setDonating(true);
  }, [address, connect]);

  const changeWallet = useCallback(async () => {
    setDonating(false);
    await disconnect();
    if (await connect()) setDonating(true);
  }, [connect, disconnect]);

  const donationCompleted = useCallback(
    (receipt: DonationReceipt) => {
      setDonating(false);
      sileo.action({
        title: "Donación recibida",
        description: `Gracias. Tus ${receipt.amount} USDC ya están en la cuenta de la fundación.`,
        duration: 10000,
        button: {
          title: "Ver comprobante",
          onClick: () => window.open(receipt.txUrl, "_blank", "noopener,noreferrer"),
        },
      });
      setTimeout(() => {
        refresh();
        setDonationsMade((count) => count + 1);
      }, AFTER_DONATION_MS);
    },
    [refresh],
  );

  const site = useMemo<Site>(
    () => ({ wallet, state, refresh, donate, donateBusy: wallet.connecting, donationsMade }),
    [wallet, state, refresh, donate, donationsMade],
  );

  const campaign = state.kind === "ready" ? state.campaign : null;

  return (
    <SiteContext.Provider value={site}>
      {children}
      {address && campaign && (
        <DonateDialog
          open={donating}
          walletAddress={address}
          foundationName={campaign.foundationName}
          asset={campaign.asset}
          onClose={() => setDonating(false)}
          onChangeWallet={changeWallet}
          onDonated={donationCompleted}
        />
      )}
    </SiteContext.Provider>
  );
}

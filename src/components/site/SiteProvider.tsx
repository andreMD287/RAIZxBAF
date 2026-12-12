"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sileo } from "sileo";
import { foundation } from "@/content/foundation";
import type { Campaign } from "@/lib/campaign/types";
import { money } from "@/lib/campaign/format";
import { GENERAL_ID, type NeedView } from "@/lib/needs/types";
import { DonateDialog, type DonationReceipt, type DonationTarget } from "../DonateDialog";
import { useWallet, type Wallet } from "../wallet/useWallet";

/**
 * Lo que comparten todas las páginas públicas: la billetera conectada,
 * la campaña y las necesidades leídas de la red, y el diálogo para donar.
 * Así el botón "Donar" funciona igual en el encabezado, en el inicio y en la campaña.
 */

/** Cada cuánto se vuelve a leer la red para que el avance se vea en vivo. */
const REFRESH_MS = 8000;
/** La red tarda unos segundos en mostrar un pago recién hecho. */
const AFTER_DONATION_MS = 4000;

export type CampaignState =
  | { kind: "loading" }
  | { kind: "ready"; campaign: Campaign }
  /** La fundación no tiene ninguna campaña con su aporte bloqueado. */
  | { kind: "empty" }
  | { kind: "error"; message: string };

type CampaignsState =
  | { kind: "loading" }
  | { kind: "ready"; campaigns: Campaign[] }
  | { kind: "error"; message: string };

/** Siempre se puede donar sin destino, aunque la lista de necesidades no haya cargado. */
const GENERAL_TARGET: DonationTarget = {
  id: GENERAL_ID,
  title: "Donde más se necesite",
  description: "La fundación lo usa en lo más urgente de cada mes.",
};

interface Site {
  wallet: Wallet;
  /** La campaña que el sitio muestra primero: la más reciente con su aporte bloqueado. */
  state: CampaignState;
  /** Todas las campañas, incluidas las que aún esperan su aporte; null mientras cargan. */
  campaigns: Campaign[] | null;
  /** Las necesidades de la fundación con lo recibido; null mientras cargan. */
  needs: NeedView[] | null;
  /** Vuelve a leer la campaña y las necesidades de la red. */
  refresh: () => Promise<void>;
  /**
   * Abre el selector de billeteras si hace falta y luego el diálogo para donar,
   * con `destination` ya marcado (una necesidad, una campaña o nada en particular).
   */
  donate: (destination?: string) => Promise<void>;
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

async function fetchCampaigns(): Promise<CampaignsState> {
  try {
    const response = await fetch("/api/campanas", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) {
      return { kind: "error", message: body.error ?? "No se pudieron leer las campañas" };
    }
    return { kind: "ready", campaigns: body as Campaign[] };
  } catch {
    return { kind: "error", message: "No se pudieron leer las campañas" };
  }
}

async function fetchNeeds(): Promise<NeedView[] | null> {
  try {
    const response = await fetch("/api/necesidades", { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as NeedView[];
  } catch {
    return null;
  }
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState<CampaignsState>({ kind: "loading" });
  const [needs, setNeeds] = useState<NeedView[] | null>(null);
  /** A qué llega marcado el diálogo abierto; null cuando está cerrado. */
  const [donating, setDonating] = useState<string | null>(null);
  /** Cambia cada vez que se abre el diálogo, para que empiece limpio. */
  const [turn, setTurn] = useState(0);
  const [donationsMade, setDonationsMade] = useState(0);
  const wallet = useWallet();

  const refresh = useCallback(async () => {
    const [nextCampaigns, nextNeeds] = await Promise.all([fetchCampaigns(), fetchNeeds()]);
    // Un fallo momentáneo no debe borrar lo que ya se muestra.
    setLoaded((current) =>
      nextCampaigns.kind === "error" && current.kind === "ready" ? current : nextCampaigns,
    );
    setNeeds((current) => nextNeeds ?? current);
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
  const campaigns = loaded.kind === "ready" ? loaded.campaigns : null;

  const state = useMemo<CampaignState>(() => {
    if (loaded.kind !== "ready") return loaded;
    // El servidor las entrega ordenadas: la primera con aporte bloqueado es la destacada.
    const featured = loaded.campaigns.find((campaign) => campaign.matchLocked);
    return featured ? { kind: "ready", campaign: featured } : { kind: "empty" };
  }, [loaded]);

  const targets = useMemo<DonationTarget[]>(() => {
    const fromNeeds: DonationTarget[] = (needs ?? [])
      .filter((need) => need.active)
      .map((need) => ({ id: need.id, title: need.title, description: need.description }));
    const list = fromNeeds.some((item) => item.id === GENERAL_ID)
      ? fromNeeds
      : [GENERAL_TARGET, ...fromNeeds];
    for (const campaign of campaigns ?? []) {
      if (campaign.status !== "open" || !campaign.matchLocked) continue;
      list.push({
        id: campaign.id,
        title: campaign.title,
        description: `Campaña con meta: si la comunidad llega a ${money(campaign.goalAmount)} ${campaign.asset}, un donante aporta ${money(campaign.matchAmount)} más.`,
        badge: "Con contrapartida",
      });
    }
    return list;
  }, [needs, campaigns]);

  // El selector de billeteras se abre antes que el diálogo: un diálogo modal
  // dejaría inactivo todo lo demás, incluido el selector.
  const open = useCallback((target: string) => {
    setTurn((current) => current + 1);
    setDonating(target);
  }, []);

  const donate = useCallback(
    async (destination?: string) => {
      const connected = address ?? (await connect());
      if (connected) open(destination ?? GENERAL_ID);
    },
    [address, connect, open],
  );

  const changeWallet = useCallback(async () => {
    const target = donating ?? GENERAL_ID;
    setDonating(null);
    await disconnect();
    if (await connect()) open(target);
  }, [connect, disconnect, donating, open]);

  const donationCompleted = useCallback(
    (receipt: DonationReceipt) => {
      setDonating(null);
      const where = receipt.destination?.title;
      sileo.action({
        title: "Donación recibida",
        description: `Gracias. Tus ${money(receipt.amount)} USDC ya están en la cuenta de la fundación${where ? `, para «${where}»` : ""}.`,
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
    () => ({
      wallet,
      state,
      campaigns,
      needs,
      refresh,
      donate,
      donateBusy: wallet.connecting,
      donationsMade,
    }),
    [wallet, state, campaigns, needs, refresh, donate, donationsMade],
  );

  return (
    <SiteContext.Provider value={site}>
      {children}
      {address && (
        <DonateDialog
          // Cada vez que se abre empieza limpio, con el destino pedido ya marcado.
          key={turn}
          open={donating !== null}
          walletAddress={address}
          foundationName={foundation.name}
          asset="USDC"
          targets={targets}
          initialTarget={donating ?? GENERAL_ID}
          onClose={() => setDonating(null)}
          onChangeWallet={changeWallet}
          onDonated={donationCompleted}
        />
      )}
    </SiteContext.Provider>
  );
}

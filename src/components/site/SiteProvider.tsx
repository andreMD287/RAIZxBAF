"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { foundation } from "@/content/foundation";
import { acceptsDonations, highlightedCampaign } from "@/lib/campaign/featured";
import type { Campaign } from "@/lib/campaign/types";
import { money } from "@/lib/campaign/format";
import { GENERAL_ID, type NeedView } from "@/lib/needs/types";
import { DonateDialog, type DonationTarget } from "../DonateDialog";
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
  /** No hay ninguna campaña abierta ni recién cumplida para destacar. */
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
  /** La campaña que el sitio destaca: una abierta con su aporte puesto, o una recién cumplida. */
  state: CampaignState;
  /** Todas las campañas, incluidas las que aún esperan su aporte; null mientras cargan. */
  campaigns: Campaign[] | null;
  /** Las necesidades de la fundación con lo recibido; null mientras cargan. */
  needs: NeedView[] | null;
  /** Verdadero si las necesidades no se pudieron leer y todavía no hay nada que mostrar. */
  needsFailed: boolean;
  /** Vuelve a leer la campaña y las necesidades de la red. */
  refresh: () => Promise<void>;
  /**
   * Abre el diálogo para donar con `destination` ya marcado (una necesidad,
   * una campaña o nada en particular). La billetera se conecta adentro.
   */
  donate: (destination?: string, amount?: number) => void;
  /** Verdadero mientras la persona elige su billetera. */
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
  const [needsFailed, setNeedsFailed] = useState(false);
  /** A qué llega marcado el diálogo abierto; null cuando está cerrado. */
  const [donating, setDonating] = useState<string | null>(null);
  /** Cambia cada vez que se abre el diálogo, para que empiece limpio. */
  const [turn, setTurn] = useState(0);
  /** El monto con el que se pidió abrir el diálogo, cuando viene de un ejemplo en pesos. */
  const [presetAmount, setPresetAmount] = useState<number | undefined>(undefined);
  const [donationsMade, setDonationsMade] = useState(0);
  /**
   * Mientras la persona elige su billetera el diálogo se esconde: un diálogo
   * modal deja inactivo todo lo demás, incluido el selector de billeteras.
   */
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const wallet = useWallet();

  const refresh = useCallback(async () => {
    const [nextCampaigns, nextNeeds] = await Promise.all([fetchCampaigns(), fetchNeeds()]);
    // Un fallo momentáneo no debe borrar lo que ya se muestra.
    setLoaded((current) =>
      nextCampaigns.kind === "error" && current.kind === "ready" ? current : nextCampaigns,
    );
    setNeeds((current) => nextNeeds ?? current);
    setNeedsFailed(nextNeeds === null);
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
    // Una campaña vencida no se destaca: queda en la lista de campañas anteriores.
    const featured = highlightedCampaign(loaded.campaigns);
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
      if (!acceptsDonations(campaign)) continue;
      list.push({
        id: campaign.id,
        title: campaign.title,
        description: `Campaña con contrapartida: si la comunidad llega a ${money(campaign.goalAmount)} ${campaign.asset}, un donante aporta ${money(campaign.matchAmount)} más.`,
        badge: "Con contrapartida",
      });
    }
    return list;
  }, [needs, campaigns]);

  const donate = useCallback((destination?: string, amount?: number) => {
    setTurn((current) => current + 1);
    setPresetAmount(amount);
    setDonating(destination ?? GENERAL_ID);
  }, []);

  /** Esconde el diálogo, deja elegir billetera y lo vuelve a mostrar tal como estaba. */
  const pickWallet = useCallback(
    async (replace: boolean) => {
      pickingRef.current = true;
      setPicking(true);
      try {
        if (replace) await disconnect();
        await connect();
      } finally {
        pickingRef.current = false;
        setPicking(false);
      }
    },
    [connect, disconnect],
  );

  const closeDialog = useCallback(() => {
    // Esconderlo para elegir billetera no es cerrarlo.
    if (!pickingRef.current) setDonating(null);
  }, []);

  const donationCompleted = useCallback(() => {
    setTimeout(() => {
      refresh();
      setDonationsMade((count) => count + 1);
    }, AFTER_DONATION_MS);
  }, [refresh]);

  const site = useMemo<Site>(
    () => ({
      wallet,
      state,
      campaigns,
      needs,
      needsFailed,
      refresh,
      donate,
      donateBusy: wallet.connecting,
      donationsMade,
    }),
    [wallet, state, campaigns, needs, needsFailed, refresh, donate, donationsMade],
  );

  return (
    <SiteContext.Provider value={site}>
      {children}
      <DonateDialog
        // Cada vez que se abre empieza limpio, con el destino pedido ya marcado.
        key={turn}
        open={donating !== null && !picking}
        walletAddress={address}
        connecting={picking}
        foundationName={foundation.name}
        asset="USDC"
        targets={targets}
        initialTarget={donating ?? GENERAL_ID}
        initialAmount={presetAmount}
        onClose={closeDialog}
        onConnect={() => pickWallet(false)}
        onChangeWallet={() => pickWallet(true)}
        onDonated={donationCompleted}
      />
    </SiteContext.Provider>
  );
}

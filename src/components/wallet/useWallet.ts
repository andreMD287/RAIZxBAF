"use client";

import { useCallback, useEffect, useState } from "react";
import { connectWallet, connectedWalletAddress, disconnectWallet } from "@/lib/wallet/kit";

export interface Wallet {
  /** Dirección de la billetera conectada, o null si no hay ninguna. */
  address: string | null;
  connecting: boolean;
  /** Abre el selector de billeteras. Devuelve null si la persona lo cierra sin conectar. */
  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
}

export function useWallet(): Wallet {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    let active = true;
    connectedWalletAddress().then((saved) => {
      if (active && saved) setAddress(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const connected = await connectWallet();
      setAddress(connected);
      return connected;
    } catch {
      // Cerrar el selector sin elegir billetera no es un error.
      return null;
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    await disconnectWallet().catch(() => undefined);
    setAddress(null);
  }, []);

  return { address, connecting, connect, disconnect };
}

"use client";

import { useEffect, useState } from "react";
import type { WalletStatus } from "@/lib/stellar/wallet-status";

/**
 * El estado de la billetera conectada para donar. `null` mientras se lee o si
 * no se pudo leer: en ese caso el diálogo no estorba y la donación sigue su
 * curso normal.
 */
export function useWalletStatus(address: string | null, enabled: boolean): WalletStatus | null {
  const [read, setRead] = useState<{ address: string; status: WalletStatus } | null>(null);
  /** Cambia cuando la persona vuelve a la pestaña: pudo haber preparado su billetera mientras tanto. */
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const onFocus = () => setVisit((count) => count + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [enabled]);

  useEffect(() => {
    if (!address || !enabled) return;
    let active = true;
    fetch(`/api/billetera?address=${address}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((status: WalletStatus | null) => {
        if (active && status) setRead({ address, status });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [address, enabled, visit]);

  // Lo leído para otra billetera no vale para la que está conectada ahora.
  return read && read.address === address ? read.status : null;
}

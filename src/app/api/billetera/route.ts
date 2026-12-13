import { StrKey } from "@stellar/stellar-sdk";
import type { NextRequest } from "next/server";
import { fetchWalletStatus } from "@/lib/stellar/wallet-status";

/**
 * Qué tan lista está una billetera para donar: si existe en la red, si tiene
 * USDC activado y cuánto tiene. Es información pública de la red; se pide
 * aquí para que el diálogo de donar la muestre antes de enviar nada.
 */
export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")?.trim() ?? "";
  if (!StrKey.isValidEd25519PublicKey(address)) {
    return Response.json({ error: "Esa no es una dirección de billetera válida." }, { status: 400 });
  }
  try {
    return Response.json(await fetchWalletStatus(address));
  } catch (error) {
    console.error("No se pudo leer el estado de la billetera:", error);
    return Response.json(
      { error: "No pudimos leer el saldo de tu billetera en este momento." },
      { status: 502 },
    );
  }
}

import { buildSignInChallenge, SignInError } from "@/lib/auth/challenge";
import { ServerKeyMissingError, serverKeypair } from "@/lib/auth/server";
import { readCampaignConfig } from "@/lib/campaign/config";
import { NETWORK_PASSPHRASE } from "@/lib/stellar/network";

/**
 * Paso 1 de entrar al panel: entrega el reto que la fundación firma con su
 * billetera. Solo la billetera de la fundación recibe un reto.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { address?: unknown } | null;
    const address = typeof body?.address === "string" ? body.address.trim() : "";
    if (!address) {
      return Response.json({ error: "Falta la dirección de la billetera." }, { status: 400 });
    }

    const { foundationAddress } = await readCampaignConfig();
    if (address !== foundationAddress) {
      return Response.json(
        {
          error:
            "Esta billetera no tiene acceso al panel. Cambia de cuenta en tu billetera y vuelve a intentar.",
          code: "not_foundation",
        },
        { status: 403 },
      );
    }

    const xdr = buildSignInChallenge(serverKeypair(), address);
    return Response.json({ xdr, networkPassphrase: NETWORK_PASSPHRASE });
  } catch (error) {
    if (error instanceof SignInError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ServerKeyMissingError) {
      console.error("No se puede abrir el panel: falta VERIFIER_SECRET en el servidor.");
      return Response.json(
        {
          error:
            "El panel no está disponible en este momento. Vuelve a intentarlo más tarde.",
          code: "not_configured",
        },
        { status: 503 },
      );
    }
    console.error(error);
    return Response.json({ error: "No pudimos preparar el inicio de sesión." }, { status: 500 });
  }
}

import { SignInError, verifySignInChallenge } from "@/lib/auth/challenge";
import { closeSession, foundationSession, openSession, serverKeypair } from "@/lib/auth/server";
import { readCampaignConfig } from "@/lib/campaign/config";
import { PUBLIC_MESSAGES, publicError } from "@/lib/http/public-error";

/** Dice si en este navegador hay una sesión abierta de la fundación, sin revelar nada más. */
export async function GET() {
  try {
    return Response.json({ signedIn: (await foundationSession()) !== null });
  } catch {
    return Response.json({ signedIn: false });
  }
}

/** Paso 2 de entrar al panel: comprueba la firma del reto y abre la sesión. */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { xdr?: unknown } | null;
    const xdr = typeof body?.xdr === "string" ? body.xdr : "";
    if (!xdr) {
      return Response.json({ error: PUBLIC_MESSAGES.incomplete }, { status: 400 });
    }

    const address = verifySignInChallenge(serverKeypair(), xdr);
    const { foundationAddress } = await readCampaignConfig();
    if (address !== foundationAddress) {
      return Response.json(
        { error: "Esta billetera no tiene acceso al panel.", code: "not_foundation" },
        { status: 403 },
      );
    }

    await openSession(address);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof SignInError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    const message = publicError(
      error,
      "api/fundacion/sesion",
      "No pudimos iniciar la sesión. Vuelve a intentar en un momento.",
    );
    return Response.json({ error: message }, { status: 500 });
  }
}

/** Cierra la sesión de la fundación. */
export async function DELETE() {
  await closeSession();
  return Response.json({ ok: true });
}

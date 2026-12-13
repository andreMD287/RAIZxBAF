import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { assertStoreWritable } from "@/lib/campaign/config";
import { parseCampaignDraft } from "@/lib/campaign/create";
import {
  CampaignBeingCreatedError,
  FoundationUnknownError,
  launchCampaign,
} from "@/lib/campaign/launch";
import { loadCampaign } from "@/lib/campaign/load";
import { storeReadOnlyResponse } from "@/lib/campaign/store-http";
import { PUBLIC_MESSAGES, publicError } from "@/lib/http/public-error";
import { verifierKeysFromEnv } from "@/lib/panel/keys";

/**
 * La fundación crea una campaña con contrapartida. El servidor despliega el
 * contrato que retendrá el aporte y guarda la campaña; a partir de ahí falta
 * que su donante bloquee el aporte para que empiece a recibir donaciones.
 */
export async function POST(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const result = parseCampaignDraft(await request.json().catch(() => null));
    if (!result.ok) {
      return Response.json(
        { error: "Revisa los campos marcados.", fields: result.errors },
        { status: 400 },
      );
    }
    // Antes de abrir el contrato: si no se va a poder guardar, no se crea nada en la red.
    assertStoreWritable();
    const keys = verifierKeysFromEnv();
    if (!keys) {
      const error = publicError(
        "Faltan las llaves para crear el contrato de la campaña: TRUSTLESS_API_KEY, VERIFIER_SECRET o RESOLVER_SECRET.",
        "api/fundacion/campanas",
        PUBLIC_MESSAGES.unavailablePanel,
      );
      return Response.json({ error }, { status: 503 });
    }

    let created;
    try {
      created = await launchCampaign(result.draft, keys);
    } catch (error) {
      if (error instanceof CampaignBeingCreatedError) {
        return Response.json({ error: error.message }, { status: 409 });
      }
      if (error instanceof FoundationUnknownError) {
        // El mensaje es para quien llena el formulario; cómo se arregla va al registro.
        console.error("[api/fundacion/campanas]", error.detail);
        return Response.json({ error: error.message }, { status: 503 });
      }
      const readOnly = storeReadOnlyResponse(error);
      if (readOnly) return readOnly;
      const message = publicError(
        error,
        "api/fundacion/campanas",
        "No pudimos crear la campaña, así que no se guardó. Vuelve a intentar en un momento.",
      );
      return Response.json({ error: message }, { status: 502 });
    }

    return Response.json(
      { ok: true, campaign: await loadCampaign(new Date(), created.id) },
      { status: 201 },
    );
  } catch (error) {
    const readOnly = storeReadOnlyResponse(error);
    if (readOnly) return readOnly;
    // Aquí también se llega con la campaña ya creada, si falla al leerla de vuelta:
    // repetir sin mirar la lista la crearía dos veces.
    const message = publicError(
      error,
      "api/fundacion/campanas",
      "No pudimos confirmar si la campaña quedó creada. Recarga la página y revisa la lista antes de volver a intentar.",
    );
    return Response.json({ error: message }, { status: 500 });
  }
}

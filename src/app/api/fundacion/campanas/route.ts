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
      return Response.json(
        { error: "Al servidor le faltan las llaves para crear el contrato de la campaña." },
        { status: 503 },
      );
    }

    let created;
    try {
      created = await launchCampaign(result.draft, keys);
    } catch (error) {
      if (error instanceof CampaignBeingCreatedError) {
        return Response.json({ error: error.message }, { status: 409 });
      }
      if (error instanceof FoundationUnknownError) {
        return Response.json({ error: error.message }, { status: 503 });
      }
      const readOnly = storeReadOnlyResponse(error);
      if (readOnly) return readOnly;
      console.error(error);
      return Response.json(
        {
          error:
            "No se pudo crear el contrato que retiene el aporte, así que la campaña no se guardó. Vuelve a intentar en un momento.",
        },
        { status: 502 },
      );
    }

    return Response.json(
      { ok: true, campaign: await loadCampaign(new Date(), created.id) },
      { status: 201 },
    );
  } catch (error) {
    const readOnly = storeReadOnlyResponse(error);
    if (readOnly) return readOnly;
    console.error(error);
    return Response.json({ error: "No se pudo crear la campaña." }, { status: 500 });
  }
}

import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { parseCampaignDraft } from "@/lib/campaign/create";
import {
  CampaignBeingCreatedError,
  FoundationUnknownError,
  launchCampaign,
} from "@/lib/campaign/launch";
import { loadCampaign } from "@/lib/campaign/load";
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
    console.error(error);
    return Response.json({ error: "No se pudo crear la campaña." }, { status: 500 });
  }
}

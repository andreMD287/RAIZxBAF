import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { CampaignNotFoundError, readCampaignConfig, updateCampaign } from "@/lib/campaign/config";
import { storeReadOnlyResponse } from "@/lib/campaign/store-http";
import { parseCampaignTexts, withCampaignTexts } from "@/lib/campaign/edit";

/**
 * La fundación cambia los textos de una campaña: la del "id" que llega o, sin
 * él, la que el sitio muestra primero. La meta, el plazo y el aporte no se editan.
 */
export async function PATCH(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const result = parseCampaignTexts(body);
    if (!result.ok) {
      return Response.json(
        { error: "Revisa los campos marcados.", fields: result.errors },
        { status: 400 },
      );
    }
    const asked = typeof body?.id === "string" && body.id.trim() ? body.id.trim().toUpperCase() : undefined;
    const { id } = await readCampaignConfig(asked);
    // Se aplica sobre la versión más reciente para no pisar un cambio del verificador.
    await updateCampaign(id, (latest) => withCampaignTexts(latest, result.texts));
    return Response.json({ ok: true, id, texts: result.texts });
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    const readOnly = storeReadOnlyResponse(error);
    if (readOnly) return readOnly;
    console.error(error);
    return Response.json({ error: "No se pudieron guardar los cambios." }, { status: 500 });
  }
}

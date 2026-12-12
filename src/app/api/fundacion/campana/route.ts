import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { readCampaignConfig, writeCampaignConfig } from "@/lib/campaign/config";
import { parseCampaignTexts, withCampaignTexts } from "@/lib/campaign/edit";

/** La fundación cambia los textos de su campaña. La meta, el plazo y el aporte no se editan. */
export async function PATCH(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const result = parseCampaignTexts(await request.json().catch(() => null));
    if (!result.ok) {
      return Response.json(
        { error: "Revisa los campos marcados.", fields: result.errors },
        { status: 400 },
      );
    }
    // Se lee justo antes de escribir para no pisar un cambio del verificador.
    const config = await readCampaignConfig();
    await writeCampaignConfig(withCampaignTexts(config, result.texts));
    return Response.json({ ok: true, texts: result.texts });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "No se pudieron guardar los cambios." }, { status: 500 });
  }
}

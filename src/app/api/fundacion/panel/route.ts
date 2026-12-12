import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { readCampaignConfig } from "@/lib/campaign/config";
import { loadCampaign } from "@/lib/campaign/load";
import { decideAction, escrowStateFromEvents } from "@/lib/campaign/status";
import { loadIncome } from "@/lib/income/load";
import { verifierKeysFromEnv } from "@/lib/panel/keys";
import type { PanelView } from "@/lib/panel/types";

/** Datos del panel de la fundación. Solo responde a la fundación con sesión abierta. */
export async function GET() {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const [income, campaign, config] = await Promise.all([
      loadIncome(),
      loadCampaign(),
      readCampaignConfig(),
    ]);
    const view: PanelView = {
      income,
      campaign,
      nextAction: decideAction(campaign.status, escrowStateFromEvents(config.events)),
      canExecute: verifierKeysFromEnv() !== null,
    };
    return Response.json(view);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return Response.json({ error: message }, { status: 500 });
  }
}

import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { readCampaignConfig } from "@/lib/campaign/config";
import { loadCampaign } from "@/lib/campaign/load";
import { decideAction, escrowStateFromEvents } from "@/lib/campaign/status";
import { incomeViewOf, loadLedger } from "@/lib/income/load";
import { buildNeedViews } from "@/lib/needs/build";
import { verifierKeysFromEnv } from "@/lib/panel/keys";
import type { PanelView } from "@/lib/panel/types";

/** Datos del panel de la fundación. Solo responde a la fundación con sesión abierta. */
export async function GET() {
  if (!(await foundationSession())) return notSignedIn();
  try {
    // Los pagos de la fundación se leen una sola vez para ingresos y necesidades.
    const [ledger, campaign, config] = await Promise.all([
      loadLedger(),
      loadCampaign(),
      readCampaignConfig(),
    ]);
    const view: PanelView = {
      income: await incomeViewOf(ledger),
      needs: buildNeedViews(ledger.needs, ledger.income),
      campaigns: [
        { campaign, nextAction: decideAction(campaign.status, escrowStateFromEvents(config.events)) },
      ],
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

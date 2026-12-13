import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { campaignsFromPayments } from "@/lib/campaign/load";
import { decideAction, escrowStateFromEvents } from "@/lib/campaign/status";
import { featuredCampaign } from "@/lib/campaign/store";
import { publicError } from "@/lib/http/public-error";
import { incomeViewOf, loadLedger } from "@/lib/income/load";
import { buildNeedViews } from "@/lib/needs/build";
import { verifierKeysFromEnv } from "@/lib/panel/keys";
import type { PanelCampaign, PanelView } from "@/lib/panel/types";

/** Datos del panel de la fundación. Solo responde a la fundación con sesión abierta. */
export async function GET() {
  if (!(await foundationSession())) return notSignedIn();
  try {
    // Los pagos de la fundación se leen una sola vez para ingresos, necesidades y campañas.
    const ledger = await loadLedger();
    const now = new Date();
    const campaigns: PanelCampaign[] = campaignsFromPayments(ledger.campaigns, ledger.payments, now).map(
      (campaign) => {
        const config = ledger.campaigns.find((item) => item.id === campaign.id);
        return {
          campaign,
          nextAction: decideAction(campaign.status, escrowStateFromEvents(config?.events ?? [])),
        };
      },
    );
    const featuredId = featuredCampaign(ledger.campaigns, now)?.id;
    const featured = campaigns.find((item) => item.campaign.id === featuredId) ?? campaigns[0];
    const view: PanelView = {
      income: await incomeViewOf(ledger),
      needs: buildNeedViews(ledger.needs, ledger.income),
      campaigns,
      campaign: featured.campaign,
      nextAction: featured.nextAction,
      canExecute: verifierKeysFromEnv() !== null,
    };
    return Response.json(view);
  } catch (error) {
    return Response.json({ error: publicError(error, "api/fundacion/panel") }, { status: 500 });
  }
}

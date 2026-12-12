import { readCampaignConfig } from "@/lib/campaign/config";
import { loadCampaign } from "@/lib/campaign/load";
import { donationErrorResponse, requiredText } from "@/lib/stellar/donation-http";
import { buildDonationTx } from "@/lib/stellar/donation-tx";
import { NETWORK_PASSPHRASE } from "@/lib/stellar/network";

/**
 * Paso 1 de donar: devuelve la transacción sin firmar para que el donante
 * la revise y la firme en su propia wallet. Aquí nunca se toca una llave.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const donor = requiredText(body, "donor");
    const amount = requiredText(body, "amount");

    const campaign = await loadCampaign();
    if (campaign.status !== "open") {
      return Response.json(
        { error: "Esta campaña ya no está recibiendo donaciones para la meta.", code: "campaign_closed" },
        { status: 409 },
      );
    }

    const config = await readCampaignConfig();
    const xdr = await buildDonationTx(donor, amount, config);
    return Response.json({ xdr, networkPassphrase: NETWORK_PASSPHRASE });
  } catch (error) {
    return donationErrorResponse(error);
  }
}

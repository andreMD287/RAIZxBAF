import { readCampaignConfig } from "@/lib/campaign/config";
import { stroopsToNumber } from "@/lib/campaign/money";
import { donationErrorResponse, requiredText } from "@/lib/stellar/donation-http";
import { submitDonation, validateSignedDonation } from "@/lib/stellar/donation-tx";
import { explorerTxUrl } from "@/lib/stellar/network";

/**
 * Paso 2 de donar: recibe la transacción ya firmada por la wallet, comprueba
 * que sea una donación a esta campaña y la envía a la red.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const signedXdr = requiredText(body, "signedXdr");

    const config = await readCampaignConfig();
    const donation = validateSignedDonation(signedXdr, config);
    const hash = await submitDonation(signedXdr);

    return Response.json({
      hash,
      txUrl: explorerTxUrl(hash),
      amount: stroopsToNumber(donation.amount),
    });
  } catch (error) {
    return donationErrorResponse(error);
  }
}

import { stroopsToNumber } from "@/lib/campaign/money";
import { cleanDestination } from "@/lib/donations/destination";
import { resolveDonation } from "@/lib/donations/resolve";
import { donationErrorResponse, requiredText } from "@/lib/stellar/donation-http";
import { donationMemoOf, submitDonation, validateSignedDonation } from "@/lib/stellar/donation-tx";
import { explorerTxUrl } from "@/lib/stellar/network";

/**
 * Paso 2 de donar: recibe la transacción ya firmada por la wallet, comprueba
 * que sea una donación a su destino y la envía a la red.
 *
 * Si no llega "destination", se toma del memo de la transacción firmada: así
 * se envía lo mismo que se preparó. Lo que no sea una donación reconocible a
 * la fundación se rechaza sin enviarlo.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const signedXdr = requiredText(body, "signedXdr");

    const asked = cleanDestination(body?.destination) ?? donationMemoOf(signedXdr);
    const { destination, target } = await resolveDonation(asked);
    const donation = validateSignedDonation(signedXdr, target);
    const hash = await submitDonation(signedXdr);

    return Response.json({
      hash,
      txUrl: explorerTxUrl(hash),
      amount: stroopsToNumber(donation.amount),
      destination: { kind: destination.kind, id: destination.id, title: destination.title },
    });
  } catch (error) {
    return donationErrorResponse(error);
  }
}

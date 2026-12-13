import { resolveDonation } from "@/lib/donations/resolve";
import { donationErrorResponse, requiredText } from "@/lib/stellar/donation-http";
import { buildDonationTx } from "@/lib/stellar/donation-tx";
import { NETWORK_PASSPHRASE } from "@/lib/stellar/network";

/**
 * Paso 1 de donar: devuelve la transacción sin firmar para que el donante
 * la revise y la firme en su propia billetera. Aquí nunca se toca una llave.
 *
 * "destination" dice para qué es: el identificador de una campaña, el de una
 * necesidad o "GENERAL". Sin él, la donación va a la campaña destacada.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const donor = requiredText(body, "donor");
    const amount = requiredText(body, "amount");

    const { destination, target } = await resolveDonation(body?.destination);
    const xdr = await buildDonationTx(donor, amount, target);
    return Response.json({
      xdr,
      networkPassphrase: NETWORK_PASSPHRASE,
      destination: { kind: destination.kind, id: destination.id, title: destination.title },
    });
  } catch (error) {
    return donationErrorResponse(error);
  }
}

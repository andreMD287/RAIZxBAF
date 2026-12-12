import { Keypair, WebAuth } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE } from "../stellar/network";

/**
 * Inicio de sesión con billetera, según el estándar SEP-10 de Stellar.
 * El servidor entrega un reto y la persona lo firma con su billetera. La firma
 * prueba que la billetera es suya sin que exista ninguna contraseña que robar.
 * El reto es una transacción que no se puede enviar a la red: no mueve dinero.
 */

/** Nombre que la billetera le muestra a la persona al firmar. */
const HOME_DOMAIN = "semillas-de-amor";
/** Tiempo para firmar el reto antes de que venza. */
const CHALLENGE_SECONDS = 300;

export class SignInError extends Error {}

/** Reto para que `address` pruebe que la billetera es suya. */
export function buildSignInChallenge(server: Keypair, address: string): string {
  try {
    return WebAuth.buildChallengeTx(
      server,
      address,
      HOME_DOMAIN,
      CHALLENGE_SECONDS,
      NETWORK_PASSPHRASE,
      HOME_DOMAIN,
    );
  } catch {
    throw new SignInError("La dirección de la billetera no es válida.");
  }
}

/**
 * Comprueba que el reto lo emitió este servidor, que no ha vencido y que lo
 * firmó la billetera que dice. Devuelve la dirección de esa billetera.
 */
export function verifySignInChallenge(server: Keypair, signedXdr: string): string {
  try {
    const { clientAccountID } = WebAuth.readChallengeTx(
      signedXdr,
      server.publicKey(),
      NETWORK_PASSPHRASE,
      HOME_DOMAIN,
      HOME_DOMAIN,
    );
    WebAuth.verifyChallengeTxSigners(
      signedXdr,
      server.publicKey(),
      NETWORK_PASSPHRASE,
      [clientAccountID],
      HOME_DOMAIN,
      HOME_DOMAIN,
    );
    return clientAccountID;
  } catch {
    throw new SignInError("No pudimos comprobar la firma. Vuelve a intentar.");
  }
}

/**
 * Conexión con la billetera de cada persona a través de Stellar Wallets Kit.
 * El kit solo funciona en el navegador, así que se carga la primera vez que se usa.
 * Las llaves nunca salen de la billetera: aquí solo se pide la dirección y la firma.
 */

/** Red de pruebas de Stellar. Se escribe aquí para no cargar el SDK completo en el navegador. */
const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

type Kit = typeof import("@creit.tech/stellar-wallets-kit/sdk").StellarWalletsKit;

/** Identificador con el que el kit conoce a la extensión Freighter, que ahora se llama Varial. */
const FREIGHTER_ID = "varial";
export const FREIGHTER_LABEL = "Freighter (Varial)";

/** Las billeteras que se ofrecen, en el orden en que se muestran: las más usadas en Stellar. */
const OFFERED_WALLETS = [FREIGHTER_ID, "xbull", "lobstr", "albedo"];

/**
 * La lista de billeteras tal como la ve la persona. El kit trae más de una
 * docena, casi todas desconocidas para quien dona: se ofrecen solo las más
 * usadas. A Freighter el kit ya solo la nombra por su nombre nuevo, y quien la
 * tiene instalada la busca por el de siempre: se muestran los dos.
 */
export function walletChoices<T extends { productId: string; productName: string }>(modules: T[]): T[] {
  const choices: T[] = [];
  for (const id of OFFERED_WALLETS) {
    const wallet = modules.find((item) => item.productId === id);
    if (!wallet) continue;
    if (id === FREIGHTER_ID) wallet.productName = FREIGHTER_LABEL;
    choices.push(wallet);
  }
  return choices;
}

let kitReady: Promise<Kit> | null = null;

function loadKit(): Promise<Kit> {
  kitReady ??= (async () => {
    const [{ StellarWalletsKit }, { defaultModules }, { Networks }] = await Promise.all([
      import("@creit.tech/stellar-wallets-kit/sdk"),
      import("@creit.tech/stellar-wallets-kit/modules/utils"),
      import("@creit.tech/stellar-wallets-kit/types"),
    ]);
    StellarWalletsKit.init({ modules: walletChoices(defaultModules()), network: Networks.TESTNET });
    return StellarWalletsKit;
  })();
  return kitReady;
}

/** Abre el selector de billeteras y devuelve la dirección de la que la persona conectó. */
export async function connectWallet(): Promise<string> {
  const kit = await loadKit();
  const { address } = await kit.authModal();
  return address;
}

/** Dirección de la billetera conectada en una visita anterior, si sigue disponible. */
export async function connectedWalletAddress(): Promise<string | null> {
  try {
    const kit = await loadKit();
    const { address } = await kit.getAddress();
    return address || null;
  } catch {
    return null;
  }
}

export async function disconnectWallet(): Promise<void> {
  const kit = await loadKit();
  await kit.disconnect();
}

/** Pide a la billetera que firme una transacción y devuelve la transacción firmada. */
export async function signWithWallet(xdr: string, address: string): Promise<string> {
  const kit = await loadKit();
  const { signedTxXdr } = await kit.signTransaction(xdr, {
    networkPassphrase: TESTNET_PASSPHRASE,
    address,
  });
  return signedTxXdr;
}

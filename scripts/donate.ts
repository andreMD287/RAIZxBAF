/**
 * Simula una donación de la comunidad: paga USDC a la cuenta de la fundación
 * con el memo de su destino, igual que lo haría un donante desde su wallet.
 *
 * El destino es el identificador de una campaña, el de una necesidad o
 * GENERAL (donde más se necesite). Sin destino va a la campaña destacada.
 *
 * Con --sitio la donación pasa por el servidor local, como en la página:
 * el servidor arma la transacción, aquí se firma y el servidor la envía.
 *
 * Uso: pnpm campaign:donate <monto> [1|2] [destino] [--sitio]
 */
import { BASE_FEE, Horizon, Memo, Operation, TransactionBuilder, type Keypair } from "@stellar/stellar-sdk";
import { readCampaignConfig, readCampaigns, readNeeds } from "../src/lib/campaign/config";
import { stroopsToAmount, toStroops } from "../src/lib/campaign/money";
import { findDestination, targetFor } from "../src/lib/donations/destination";
import { explorerTxUrl, HORIZON_URL, NETWORK_PASSPHRASE, USDC } from "../src/lib/stellar/network";
import { loadEnvFile, walletFromEnv } from "./lib/env";
import { sendJson } from "./lib/session";

const USAGE = "Uso: pnpm campaign:donate <monto> [1|2] [destino] [--sitio]";

/** Paga directo a la red, como una wallet cualquiera. */
async function payDirectly(donor: Keypair, amount: string, destination?: string): Promise<string> {
  const [campaigns, needs, featured] = await Promise.all([
    readCampaigns(),
    readNeeds(),
    readCampaignConfig(),
  ]);
  const found = findDestination(destination, { campaigns, needs, featured });
  const target = targetFor(found, featured.foundationAddress);

  const server = new Horizon.Server(HORIZON_URL);
  const account = await server.loadAccount(donor.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.payment({ destination: target.foundationAddress, asset: USDC, amount }))
    .addMemo(Memo.text(target.memo))
    .setTimeout(60)
    .build();
  tx.sign(donor);
  const result = await server.submitTransaction(tx);
  console.log(`Donación de ${Number(amount)} USDC a "${found.title}" (${found.id})`);
  return result.hash;
}

/** Dona pasando por las rutas del sitio: preparar, firmar y enviar. */
async function payThroughSite(donor: Keypair, amount: string, destination?: string): Promise<string> {
  const prepared = await sendJson("POST", "/api/donations/prepare", {
    donor: donor.publicKey(),
    amount,
    ...(destination ? { destination } : {}),
  });
  const draft = (await prepared.json()) as { xdr?: string; networkPassphrase?: string; error?: string };
  if (!prepared.ok || !draft.xdr) throw new Error(draft.error ?? "El sitio no preparó la donación.");

  const tx = TransactionBuilder.fromXDR(draft.xdr, draft.networkPassphrase ?? NETWORK_PASSPHRASE);
  tx.sign(donor);
  const sent = await sendJson("POST", "/api/donations/submit", { signedXdr: tx.toXDR() });
  const receipt = (await sent.json()) as {
    hash?: string;
    amount?: number;
    destination?: { id: string; title: string };
    error?: string;
  };
  if (!sent.ok || !receipt.hash) throw new Error(receipt.error ?? "El sitio no envió la donación.");
  console.log(
    `Donación de ${receipt.amount} USDC a "${receipt.destination?.title}" (${receipt.destination?.id}) por el sitio`,
  );
  return receipt.hash;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const throughSite = args.includes("--sitio");
  const [amountArg, donorArg = "1", destination] = args.filter((arg) => arg !== "--sitio");
  if (!amountArg || !["1", "2"].includes(donorArg)) throw new Error(USAGE);
  const amount = stroopsToAmount(toStroops(amountArg));

  loadEnvFile();
  const donor = walletFromEnv(donorArg === "1" ? "COMMUNITY_1" : "COMMUNITY_2");
  const hash = throughSite
    ? await payThroughSite(donor, amount, destination)
    : await payDirectly(donor, amount, destination);
  console.log(explorerTxUrl(hash));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

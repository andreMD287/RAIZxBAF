/**
 * Simula una donación de la comunidad: paga USDC a la cuenta de la fundación
 * con el memo de la campaña, igual que lo haría un donante desde su wallet.
 *
 * Uso: pnpm campaign:donate <monto> [1|2]
 */
import {
  BASE_FEE,
  Horizon,
  Memo,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { readCampaignConfig } from "../src/lib/campaign/config";
import { stroopsToAmount, toStroops } from "../src/lib/campaign/money";
import {
  explorerTxUrl,
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  USDC,
} from "../src/lib/stellar/network";
import { loadEnvFile, walletFromEnv } from "./lib/env";

async function main(): Promise<void> {
  const [amountArg, donorArg = "1"] = process.argv.slice(2);
  if (!amountArg || !["1", "2"].includes(donorArg)) {
    throw new Error("Uso: pnpm campaign:donate <monto> [1|2]");
  }
  const amount = stroopsToAmount(toStroops(amountArg));

  loadEnvFile();
  const donor = walletFromEnv(donorArg === "1" ? "COMMUNITY_1" : "COMMUNITY_2");
  const config = await readCampaignConfig();

  const server = new Horizon.Server(HORIZON_URL);
  const account = await server.loadAccount(donor.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.payment({
        destination: config.foundationAddress,
        asset: USDC,
        amount,
      }),
    )
    .addMemo(Memo.text(config.id))
    .setTimeout(60)
    .build();
  tx.sign(donor);

  const result = await server.submitTransaction(tx);
  console.log(`Donación de ${amountArg} USDC a la campaña ${config.id}`);
  console.log(explorerTxUrl(result.hash));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

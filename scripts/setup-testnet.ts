/**
 * Prepara todo lo necesario en testnet para probar una campaña:
 * crea las wallets, les pone fondos de prueba, abre la trustline de USDC,
 * compra USDC de prueba y escribe la configuración de la campaña.
 *
 * Se puede correr varias veces: solo hace lo que falte.
 */
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import {
  CAMPAIGN_CONFIG_FILE,
  campaignConfigExists,
  writeCampaignConfig,
} from "../src/lib/campaign/config";
import type { CampaignConfig } from "../src/lib/campaign/types";
import {
  FRIENDBOT_URL,
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  USDC,
} from "../src/lib/stellar/network";
import {
  ENV_FILE,
  ensureWallets,
  readEnvFile,
  WALLETS,
  writeEnvFile,
  type WalletName,
} from "./lib/env";

/** USDC de prueba que necesita cada wallet para el flujo completo. */
const USDC_NEEDED: Partial<Record<WalletName, number>> = {
  MATCH_DONOR: 250,
  COMMUNITY_1: 150,
  COMMUNITY_2: 150,
};

/** Tope de XLM que se acepta pagar por cada USDC al comprarlo en el mercado de testnet. */
const MAX_XLM_PER_USDC = 15;

const server = new Horizon.Server(HORIZON_URL);

async function accountExists(address: string): Promise<boolean> {
  try {
    await server.loadAccount(address);
    return true;
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 404) {
      return false;
    }
    throw error;
  }
}

async function fundWithFriendbot(address: string): Promise<void> {
  const response = await fetch(`${FRIENDBOT_URL}/?addr=${address}`);
  if (!response.ok) {
    throw new Error(`Friendbot respondió ${response.status} para ${address}`);
  }
}

async function usdcBalance(address: string): Promise<number | null> {
  const account = await server.loadAccount(address);
  const line = account.balances.find(
    (b) =>
      "asset_code" in b && b.asset_code === USDC.code && b.asset_issuer === USDC.issuer,
  );
  return line ? Number(line.balance) : null;
}

async function ensureUsdc(wallet: Keypair, needed: number): Promise<number> {
  const address = wallet.publicKey();
  const balance = await usdcBalance(address);
  const missing = needed - (balance ?? 0);
  if (balance !== null && missing <= 0) return balance;

  const account = await server.loadAccount(address);
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  if (balance === null) {
    builder.addOperation(Operation.changeTrust({ asset: USDC }));
  }
  if (missing > 0) {
    builder.addOperation(
      Operation.pathPaymentStrictReceive({
        sendAsset: Asset.native(),
        sendMax: (missing * MAX_XLM_PER_USDC).toFixed(7),
        destination: address,
        destAsset: USDC,
        destAmount: missing.toFixed(7),
        path: [],
      }),
    );
  }
  const tx = builder.setTimeout(60).build();
  tx.sign(wallet);
  await server.submitTransaction(tx);
  return (await usdcBalance(address)) ?? 0;
}

function defaultCampaign(addresses: Record<WalletName, string>): CampaignConfig {
  return {
    id: "RAIZ-001",
    title: "[Título de la campaña]",
    foundationName: "[Nombre de la fundación]",
    program: "[Programa que financia la campaña]",
    matchDonorName: "[Donante de la contrapartida]",
    goalAmount: "200",
    matchAmount: "200",
    startsAt: new Date().toISOString(),
    deadline: "2026-12-13T23:59:00-05:00",
    foundationAddress: addresses.FOUNDATION,
    matchDonorAddress: addresses.MATCH_DONOR,
    verifierAddress: addresses.VERIFIER,
    resolverAddress: addresses.RESOLVER,
    escrowContractId: null,
    events: [],
  };
}

async function main(): Promise<void> {
  const env = readEnvFile();
  const wallets = ensureWallets(env);
  writeEnvFile(env);
  console.log(`Llaves de prueba guardadas en ${ENV_FILE} (git lo ignora).\n`);

  const addresses = {} as Record<WalletName, string>;
  for (const name of WALLETS) {
    const wallet = wallets[name];
    const address = wallet.publicKey();
    addresses[name] = address;

    if (!(await accountExists(address))) await fundWithFriendbot(address);
    const usdc = await ensureUsdc(wallet, USDC_NEEDED[name] ?? 0);
    console.log(`${name.padEnd(12)} ${address}  USDC ${usdc.toFixed(2)}`);
  }

  if (await campaignConfigExists()) {
    console.log(`\n${CAMPAIGN_CONFIG_FILE} ya existe: no se modificó.`);
  } else {
    await writeCampaignConfig(defaultCampaign(addresses));
    console.log(`\nCampaña de prueba creada en ${CAMPAIGN_CONFIG_FILE}.`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

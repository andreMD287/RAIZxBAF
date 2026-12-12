import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Keypair } from "@stellar/stellar-sdk";

/** Las llaves de prueba viven en este archivo, que git ignora. */
export const ENV_FILE = ".env.local";

export const WALLETS = [
  "MATCH_DONOR",
  "FOUNDATION",
  "VERIFIER",
  "RESOLVER",
  "COMMUNITY_1",
  "COMMUNITY_2",
] as const;

export type WalletName = (typeof WALLETS)[number];

const envPath = () => path.join(process.cwd(), ENV_FILE);

export function loadEnvFile(): void {
  if (existsSync(envPath())) process.loadEnvFile(envPath());
}

export function readEnvFile(): Map<string, string> {
  const values = new Map<string, string>();
  if (!existsSync(envPath())) return values;
  for (const line of readFileSync(envPath(), "utf8").split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match) values.set(match[1], match[2]);
  }
  return values;
}

export function writeEnvFile(values: Map<string, string>): void {
  const header = "# Llaves de TESTNET generadas por scripts/setup-testnet.ts. No versionar.\n";
  const body = [...values].map(([key, value]) => `${key}=${value}`).join("\n");
  writeFileSync(envPath(), `${header}${body}\n`, "utf8");
}

const secretName = (wallet: WalletName) => `${wallet}_SECRET`;

export function walletFromEnv(wallet: WalletName): Keypair {
  const secret = process.env[secretName(wallet)];
  if (!secret) {
    throw new Error(
      `Falta ${secretName(wallet)} en ${ENV_FILE}. Corre "pnpm testnet:setup".`,
    );
  }
  return Keypair.fromSecret(secret);
}

/** Devuelve las wallets del archivo y crea las que falten. */
export function ensureWallets(values: Map<string, string>): Record<WalletName, Keypair> {
  const wallets = {} as Record<WalletName, Keypair>;
  for (const wallet of WALLETS) {
    const existing = values.get(secretName(wallet));
    const keypair = existing ? Keypair.fromSecret(existing) : Keypair.random();
    values.set(secretName(wallet), keypair.secret());
    wallets[wallet] = keypair;
  }
  return wallets;
}

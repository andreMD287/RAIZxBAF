/**
 * Corre el verificador una vez: lee la meta en la red y, si corresponde,
 * libera la contrapartida a la fundación o la devuelve al donante.
 *
 * Uso: pnpm campaign:verify [--dry-run]
 */
import { runVerifier, type VerifierKeys } from "../src/lib/verifier/run";
import { ENV_FILE, loadEnvFile, walletFromEnv } from "./lib/env";

const ACTIONS = {
  release: "liberar la contrapartida a la fundación",
  refund: "devolver la contrapartida al donante",
  wait: "esperar",
} as const;

function keysFromEnv(): VerifierKeys | null {
  const apiKey = process.env.TRUSTLESS_API_KEY;
  if (!apiKey) {
    console.log(`Sin TRUSTLESS_API_KEY en ${ENV_FILE}: solo se informa, no se firma.\n`);
    return null;
  }
  return {
    apiKey,
    verifier: walletFromEnv("VERIFIER"),
    resolver: walletFromEnv("RESOLVER"),
  };
}

async function main(): Promise<void> {
  loadEnvFile();
  const dryRun = process.argv.includes("--dry-run");
  const report = await runVerifier(dryRun ? null : keysFromEnv());

  console.log(
    `Comunidad: ${report.raised} de ${report.goal} USDC (${report.donations} donaciones)`,
  );
  console.log(`Estado:    ${report.status}`);
  console.log(`Decisión:  ${ACTIONS[report.action]}`);
  if (report.executed) {
    console.log("\nTransacciones:");
    for (const url of report.txUrls) console.log(`  ${url}`);
  } else if (report.action !== "wait") {
    console.log("\nNo se ejecutó ninguna transacción.");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Prueba de punta a punta de la entrada de la fundación contra el servidor local:
 * pide el reto, lo firma con la billetera de prueba de la fundación, abre la
 * sesión y lee el panel. También comprueba que sin sesión no se entra.
 *
 * Uso: pnpm panel:smoke   (con "pnpm dev" corriendo)
 */
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE } from "../src/lib/stellar/network";
import { loadEnvFile, walletFromEnv } from "./lib/env";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

async function post(path: string, body: unknown, cookie?: string): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
}

function expect(condition: boolean, message: string): void {
  if (!condition) throw new Error(`Falló: ${message}`);
  console.log(`  bien: ${message}`);
}

async function main(): Promise<void> {
  loadEnvFile();
  const foundation = walletFromEnv("FOUNDATION");

  console.log("Sin sesión");
  const closed = await fetch(`${BASE_URL}/api/fundacion/panel`);
  expect(closed.status === 401, "el panel no responde sin sesión");
  const closedCsv = await fetch(`${BASE_URL}/api/fundacion/ingresos`);
  expect(closedCsv.status === 401, "el archivo de ingresos no se descarga sin sesión");
  const closedVerify = await post("/api/fundacion/verificar", {});
  expect(closedVerify.status === 401, "no se puede pedir la verificación sin sesión");

  console.log("Con otra billetera");
  const stranger = Keypair.random();
  const refused = await post("/api/fundacion/reto", { address: stranger.publicKey() });
  expect(refused.status === 403, "una billetera ajena no recibe reto");

  console.log("Con la billetera de la fundación");
  const challenge = await post("/api/fundacion/reto", { address: foundation.publicKey() });
  expect(challenge.ok, "la fundación recibe su reto");
  const { xdr } = (await challenge.json()) as { xdr: string };

  const unsigned = await post("/api/fundacion/sesion", { xdr });
  expect(unsigned.status === 400, "el reto sin firmar no abre sesión");

  const tx = TransactionBuilder.fromXDR(xdr, NETWORK_PASSPHRASE);
  tx.sign(foundation);
  const opened = await post("/api/fundacion/sesion", { xdr: tx.toXDR() });
  expect(opened.ok, "el reto firmado abre la sesión");
  const cookie = (opened.headers.get("set-cookie") ?? "").split(";")[0];
  expect(cookie.includes("="), "el servidor entrega la cookie de sesión");

  const panel = await fetch(`${BASE_URL}/api/fundacion/panel`, { headers: { Cookie: cookie } });
  expect(panel.ok, "el panel responde con sesión");
  const view = (await panel.json()) as {
    income: { summary: { total: number; count: number }; balance: number };
    campaign: { title: string; status: string };
    nextAction: string;
  };
  console.log(
    `  panel: ${view.campaign.title} (${view.campaign.status}), ` +
      `${view.income.summary.count} ingresos, ${view.income.summary.total} USDC recibidos, ` +
      `saldo ${view.income.balance} USDC, siguiente paso: ${view.nextAction}`,
  );

  const csv = await fetch(`${BASE_URL}/api/fundacion/ingresos`, { headers: { Cookie: cookie } });
  expect(csv.ok, "el archivo de ingresos se descarga con sesión");
  const rows = (await csv.text()).trim().split("\r\n");
  expect(rows.length === view.income.summary.count + 1, "el archivo trae una fila por ingreso");

  const forged = `${cookie.slice(0, -4)}AAAA`;
  const rejected = await fetch(`${BASE_URL}/api/fundacion/panel`, { headers: { Cookie: forged } });
  expect(rejected.status === 401, "una cookie alterada no sirve");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

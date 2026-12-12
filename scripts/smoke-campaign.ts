/**
 * Prueba de punta a punta de una campaña nueva contra el servidor local y la
 * red de pruebas: la fundación la crea desde su panel, el donante bloquea el
 * aporte con su wallet, la comunidad dona hasta la meta y el verificador
 * libera el aporte a la fundación.
 *
 * Crea una campaña pequeña (meta 2 USDC, aporte 2 USDC, plazo de tres horas)
 * y al terminar la quita del archivo local para no dejarla publicada en el
 * sitio. El contrato queda en la red de pruebas. Con --dejar no la quita.
 *
 * Uso: pnpm campaign:smoke [--dejar]   (con "pnpm dev" corriendo)
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { TransactionBuilder, type Keypair } from "@stellar/stellar-sdk";
import { CAMPAIGN_CONFIG_FILE } from "../src/lib/campaign/config";
import { stroopsToAmount } from "../src/lib/campaign/money";
import { parseStoreFile, serializeStoreFile } from "../src/lib/campaign/store";
import type { Campaign } from "../src/lib/campaign/types";
import type { PanelView, VerifyResult } from "../src/lib/panel/types";
import { fetchUsdcBalance } from "../src/lib/stellar/balance";
import { NETWORK_PASSPHRASE } from "../src/lib/stellar/network";
import { loadEnvFile, walletFromEnv } from "./lib/env";
import { BASE_URL, expect, openFoundationSession, sendJson } from "./lib/session";

const GOAL = "2";
const MATCH = "2";
const HOUR_MS = 3600_000;

/** Fecha y hora de Colombia como las entrega el campo del formulario. */
function bogotaDateTime(at: Date): string {
  return new Date(at.getTime() - 5 * HOUR_MS).toISOString().slice(0, 16);
}

const hashOf = (txUrl: string) => txUrl.split("/").pop() ?? txUrl;

async function getJson<T>(pathname: string, cookie?: string): Promise<{ status: number; body: T }> {
  const response = await fetch(`${BASE_URL}${pathname}`, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: response.status, body: (await response.json()) as T };
}

async function requireUsdc(name: string, wallet: Keypair, amount: number): Promise<void> {
  const balance = Number(stroopsToAmount(await fetchUsdcBalance(wallet.publicKey())));
  if (balance < amount) {
    throw new Error(
      `La wallet de prueba ${name} tiene ${balance} USDC y la prueba necesita ${amount}. ` +
        "Consigue USDC de la red de pruebas para esa wallet y vuelve a correr la prueba.",
    );
  }
  console.log(`  ${name}: ${balance} USDC`);
}

/** Quita la campaña de prueba del archivo local; lo demás queda como estaba. */
async function removeFromLocalFile(id: string): Promise<void> {
  const file = path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);
  const store = parseStoreFile(await readFile(file, "utf8"));
  const campaigns = store.campaigns.filter((campaign) => campaign.id !== id);
  if (campaigns.length === store.campaigns.length) return;
  await writeFile(file, serializeStoreFile({ ...store, campaigns }), "utf8");
  console.log(`\nLa campaña de prueba ${id} se quitó del archivo local. Su contrato sigue en la red de pruebas.`);
}

async function run(keep: boolean): Promise<void> {
  const foundation = walletFromEnv("FOUNDATION");
  const matchDonor = walletFromEnv("MATCH_DONOR");
  const community = walletFromEnv("COMMUNITY_1");

  console.log("Saldos de las wallets de prueba");
  await requireUsdc("MATCH_DONOR", matchDonor, Number(MATCH));
  await requireUsdc("COMMUNITY_1", community, Number(GOAL));

  const form = {
    title: "Prueba de campaña nueva",
    program: "Campaña pequeña para probar de punta a punta la creación desde el panel.",
    matchDonorName: "Donante de prueba",
    goalAmount: GOAL,
    matchAmount: MATCH,
    deadline: bogotaDateTime(new Date(Date.now() + 3 * HOUR_MS)),
  };

  console.log("Sin sesión");
  const closed = await sendJson("POST", "/api/fundacion/campanas", form);
  expect(closed.status === 401, "no se crea una campaña sin sesión");

  console.log("Con la sesión de la fundación");
  const cookie = await openFoundationSession(foundation);
  const bad = await sendJson(
    "POST",
    "/api/fundacion/campanas",
    { ...form, title: " ", goalAmount: "mucho", matchAmount: "0", deadline: "2020-01-01T10:00" },
    cookie,
  );
  const badBody = (await bad.json()) as { fields?: Record<string, string> };
  expect(bad.status === 400, "una campaña con datos malos no se crea");
  expect(
    ["title", "goalAmount", "matchAmount", "deadline"].every((field) => Boolean(badBody.fields?.[field])),
    "la respuesta dice qué campos corregir",
  );

  const before = await getJson<Campaign[]>("/api/campanas");
  const created = await sendJson("POST", "/api/fundacion/campanas", form, cookie);
  const createdBody = (await created.json()) as { ok?: boolean; campaign?: Campaign; error?: string };
  if (created.status !== 201 || !createdBody.campaign) {
    throw new Error(`No se creó la campaña (${created.status}): ${createdBody.error ?? "sin detalle"}`);
  }
  const { id } = createdBody.campaign;
  const contract = hashOf(createdBody.campaign.escrowUrl);
  const hashes: Record<string, string> = {};

  try {
    expect(!before.body.some((item) => item.id === id), `se creó la campaña ${id} con un identificador nuevo`);
    expect(Boolean(contract), `tiene su contrato: ${contract}`);
    expect(createdBody.campaign.matchLocked === false, "nace sin el aporte bloqueado");
    expect(
      createdBody.campaign.goalAmount === Number(GOAL) && createdBody.campaign.matchAmount === Number(MATCH),
      "guarda la meta y el aporte que escribió la fundación",
    );
    expect(
      new Date(createdBody.campaign.deadline).getTime() === new Date(`${form.deadline}:00-05:00`).getTime(),
      "guarda el plazo en hora de Colombia",
    );

    console.log("Antes de bloquear el aporte");
    const listed = await getJson<Campaign[]>("/api/campanas");
    const position = listed.body.findIndex((item) => item.id === id);
    expect(position >= 0 && listed.body[position].matchLocked === false, "aparece en la lista pública sin aporte bloqueado");
    expect(
      listed.body.slice(position).every((item) => !item.matchLocked),
      "queda después de las campañas que ya tienen su aporte",
    );
    const single = await getJson<Campaign>(`/api/campaign?id=${id}`);
    expect(single.status === 200 && single.body.id === id, "se puede consultar por su identificador");
    const missing = await getJson<{ error?: string }>("/api/campaign?id=RAIZ-999");
    expect(missing.status === 404, "una campaña que no existe responde que no existe");

    const early = await sendJson("POST", "/api/donations/prepare", {
      donor: community.publicKey(),
      amount: GOAL,
      destination: id,
    });
    const earlyBody = (await early.json()) as { code?: string };
    expect(early.status === 400 && earlyBody.code === "destination_closed", "no recibe donaciones sin el aporte bloqueado");

    console.log("El donante bloquea el aporte");
    const asFoundation = await sendJson("POST", "/api/aporte/preparar", { id, donor: foundation.publicKey() });
    expect(
      asFoundation.status === 400 && ((await asFoundation.json()) as { code?: string }).code === "invalid_donor",
      "la fundación no puede bloquear su propio aporte",
    );
    const unknown = await sendJson("POST", "/api/aporte/preparar", { id: "RAIZ-999", donor: matchDonor.publicKey() });
    expect(
      unknown.status === 400 && ((await unknown.json()) as { code?: string }).code === "unknown_campaign",
      "no se prepara el aporte de una campaña que no existe",
    );

    const prepared = await sendJson("POST", "/api/aporte/preparar", { id, donor: matchDonor.publicKey() });
    const draft = (await prepared.json()) as { xdr?: string; ticket?: string; error?: string };
    if (!prepared.ok || !draft.xdr || !draft.ticket) {
      throw new Error(`El sitio no preparó el bloqueo del aporte: ${draft.error ?? prepared.status}`);
    }
    const tx = TransactionBuilder.fromXDR(draft.xdr, NETWORK_PASSPHRASE);
    tx.sign(matchDonor);
    const signedXdr = tx.toXDR();

    const last = draft.ticket.slice(-1) === "0" ? "1" : "0";
    const altered = await sendJson("POST", "/api/aporte/enviar", {
      id,
      signedXdr,
      ticket: draft.ticket.slice(0, -1) + last,
    });
    expect(
      altered.status === 400 && ((await altered.json()) as { code?: string }).code === "bad_ticket",
      "un comprobante alterado se rechaza",
    );
    const stillOpen = await getJson<Campaign>(`/api/campaign?id=${id}`);
    expect(stillOpen.body.matchLocked === false, "el intento rechazado no bloqueó nada");

    const sent = await sendJson("POST", "/api/aporte/enviar", { id, signedXdr, ticket: draft.ticket });
    const sentBody = (await sent.json()) as { txUrl?: string; campaign?: Campaign; error?: string };
    if (!sent.ok || !sentBody.txUrl) {
      throw new Error(`El sitio no bloqueó el aporte: ${sentBody.error ?? sent.status}`);
    }
    hashes["aporte bloqueado"] = hashOf(sentBody.txUrl);
    expect(sentBody.campaign?.matchLocked === true, "el aporte queda bloqueado cuando la red lo confirma");
    expect(
      sentBody.campaign?.events.some((event) => event.kind === "match_locked" && event.txUrl === sentBody.txUrl) === true,
      "la campaña guarda el enlace de la transacción del aporte",
    );

    const again = await sendJson("POST", "/api/aporte/preparar", { id, donor: matchDonor.publicKey() });
    expect(
      again.status === 400 && ((await again.json()) as { code?: string }).code === "already_locked",
      "no se prepara un segundo bloqueo",
    );
    const resent = await sendJson("POST", "/api/aporte/enviar", { id, signedXdr, ticket: draft.ticket });
    expect(
      resent.status === 400 && ((await resent.json()) as { code?: string }).code === "already_locked",
      "enviar dos veces la misma transacción se rechaza",
    );

    console.log("La comunidad dona");
    const donation = await sendJson("POST", "/api/donations/prepare", {
      donor: community.publicKey(),
      amount: GOAL,
      destination: id,
    });
    const donationDraft = (await donation.json()) as { xdr?: string; networkPassphrase?: string; error?: string };
    if (!donation.ok || !donationDraft.xdr) {
      throw new Error(`El sitio no preparó la donación: ${donationDraft.error ?? donation.status}`);
    }
    const donationTx = TransactionBuilder.fromXDR(donationDraft.xdr, donationDraft.networkPassphrase ?? NETWORK_PASSPHRASE);
    donationTx.sign(community);
    const submitted = await sendJson("POST", "/api/donations/submit", { signedXdr: donationTx.toXDR() });
    const receipt = (await submitted.json()) as { hash?: string; destination?: { id: string }; error?: string };
    if (!submitted.ok || !receipt.hash) {
      throw new Error(`El sitio no envió la donación: ${receipt.error ?? submitted.status}`);
    }
    hashes["donación de la comunidad"] = receipt.hash;
    expect(receipt.destination?.id === id, `la donación de ${GOAL} USDC quedó para la campaña ${id}`);
    const funded = await getJson<Campaign>(`/api/campaign?id=${id}`);
    expect(funded.body.raisedAmount === Number(GOAL) && funded.body.status === "goal_met", "la campaña llega a su meta");

    console.log("La fundación pide verificar la meta");
    const verified = await sendJson("POST", "/api/fundacion/verificar", { id }, cookie);
    const result = (await verified.json()) as VerifyResult & { error?: string };
    if (!verified.ok) throw new Error(`La verificación falló: ${result.error ?? verified.status}`);
    expect(result.action === "release" && result.executed, "el verificador libera el aporte a la fundación");
    expect(result.txUrls.length >= 2, "entrega los enlaces de sus transacciones");
    result.txUrls.forEach((url, index) => {
      hashes[`verificación ${index + 1}`] = hashOf(url);
    });

    const released = await getJson<Campaign>(`/api/campaign?id=${id}`);
    expect(released.body.status === "released", "la campaña queda con el aporte entregado");
    expect(
      ["goal_verified", "match_released"].every((kind) =>
        released.body.events.some((event) => event.kind === kind && Boolean(event.txUrl)),
      ),
      "guarda los comprobantes de la meta verificada y del aporte liberado",
    );

    const panel = await getJson<PanelView>("/api/fundacion/panel", cookie);
    const inPanel = panel.body.campaigns?.find((item) => item.campaign.id === id);
    expect(panel.status === 200 && inPanel?.campaign.status === "released", "el panel la muestra entre sus campañas");
    expect(inPanel?.nextAction === "wait", "ya no queda nada por hacer con su aporte");
    const inOrder = await getJson<Campaign[]>("/api/campanas");
    expect(
      panel.body.campaigns.map((item) => item.campaign.id).join() === inOrder.body.map((item) => item.id).join(),
      "el panel y el sitio muestran las campañas en el mismo orden",
    );

    console.log(`\nCampaña:  ${id}`);
    console.log(`Contrato: ${contract}`);
    for (const [what, hash] of Object.entries(hashes)) console.log(`${what}: ${hash}`);
  } finally {
    if (!keep) await removeFromLocalFile(id);
  }
}

async function main(): Promise<void> {
  loadEnvFile();
  await run(process.argv.includes("--dejar"));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Prueba de punta a punta de las necesidades de la fundación contra el servidor
 * local: sin sesión no se crean ni se editan; con sesión se crean, se validan,
 * se pausan y se reactivan, y el panel refleja cada cambio. La lista es interna:
 * la consulta pública solo dice cuánto se ha recibido para donde más se necesite.
 *
 * Deja creadas las necesidades de la lista si todavía no existen y no repite
 * las que ya están, así que se puede correr las veces que haga falta.
 *
 * Uso: pnpm needs:smoke   (con "pnpm dev" corriendo)
 */
import type { NeedView } from "../src/lib/needs/types";
import { loadEnvFile, walletFromEnv } from "./lib/env";
import { BASE_URL, expect, openFoundationSession, sendJson } from "./lib/session";

const NEEDS = [
  {
    title: "Arriendo del lugar",
    description: "Ayuda a pagar el arriendo de la sede de la fundación.",
  },
  {
    title: "Comida de los animales de la granja",
    description: "Ayuda a comprar el alimento de los animales de la granja.",
  },
];

/** La lista de necesidades, que solo se lee con la sesión de la fundación. */
async function panelNeeds(cookie: string): Promise<NeedView[]> {
  const response = await fetch(`${BASE_URL}/api/fundacion/panel`, { headers: { Cookie: cookie } });
  if (!response.ok) throw new Error(`La consulta del panel falló (${response.status}).`);
  return ((await response.json()) as { needs: NeedView[] }).needs;
}

async function main(): Promise<void> {
  loadEnvFile();
  const foundation = walletFromEnv("FOUNDATION");

  console.log("Sin sesión");
  const closedCreate = await sendJson("POST", "/api/fundacion/necesidades", NEEDS[0]);
  expect(closedCreate.status === 401, "no se crea una necesidad sin sesión");
  const closedEdit = await sendJson("PATCH", "/api/fundacion/necesidades", { id: "GENERAL", active: false });
  expect(closedEdit.status === 401, "no se edita una necesidad sin sesión");

  console.log("Consulta pública");
  const fund = await fetch(`${BASE_URL}/api/fondo`);
  const fundText = await fund.text();
  expect(fund.ok && fundText.includes("raisedThisMonth"), "dice cuánto se ha recibido para donde más se necesite");
  expect(!fundText.includes("title"), "no trae la lista de necesidades");
  expect((await fetch(`${BASE_URL}/api/necesidades`)).status === 404, "la lista de necesidades ya no es pública");

  console.log("Con la sesión de la fundación");
  const cookie = await openFoundationSession(foundation);
  const before = await panelNeeds(cookie);
  expect(before[0]?.id === "GENERAL", "la primera es la donación donde más se necesite");

  const empty = await sendJson("POST", "/api/fundacion/necesidades", { title: " ", description: "" }, cookie);
  const emptyBody = (await empty.json()) as { fields?: Record<string, string> };
  expect(empty.status === 400, "una necesidad sin nombre no se guarda");
  expect(Boolean(emptyBody.fields?.title && emptyBody.fields?.description), "la respuesta dice qué campos corregir");

  const ids: string[] = [];
  for (const need of NEEDS) {
    const existing = before.find((item) => item.title === need.title);
    if (existing) {
      console.log(`  ya existía: ${need.title} (${existing.id})`);
      ids.push(existing.id);
      continue;
    }
    const created = await sendJson("POST", "/api/fundacion/necesidades", need, cookie);
    const body = (await created.json()) as { need: { id: string; active: boolean } };
    expect(created.status === 201 && body.need.active, `se creó "${need.title}" con el identificador ${body.need.id}`);
    ids.push(body.need.id);
  }

  const listed = await panelNeeds(cookie);
  expect(ids.every((id) => listed.some((item) => item.id === id)), "el panel trae las necesidades creadas");
  expect(new Set(listed.map((item) => item.id)).size === listed.length, "ningún identificador se repite");

  const [target] = ids;
  const original = listed.find((item) => item.id === target) as NeedView;

  const paused = await sendJson("PATCH", "/api/fundacion/necesidades", { id: target, active: false }, cookie);
  expect(paused.ok, "la fundación puede pausar una necesidad");
  expect((await panelNeeds(cookie)).find((item) => item.id === target)?.active === false, "el panel la muestra en pausa");

  const refused = await sendJson("POST", "/api/donations/prepare", {
    donor: walletFromEnv("COMMUNITY_1").publicKey(),
    amount: "1",
    destination: target,
  });
  const refusedBody = (await refused.json()) as { code?: string };
  expect(refused.status === 400 && refusedBody.code === "destination_closed", "una necesidad en pausa no recibe donaciones");

  const badGoal = await sendJson("PATCH", "/api/fundacion/necesidades", { id: target, monthlyGoal: "mucho" }, cookie);
  expect(badGoal.status === 400, "una meta que no es un número no se guarda");

  const restored = await sendJson(
    "PATCH",
    "/api/fundacion/necesidades",
    { id: target, description: original.description, monthlyGoal: original.monthlyGoal, active: original.active },
    cookie,
  );
  const restoredBody = (await restored.json()) as { need: { id: string; active: boolean; title: string } };
  expect(restored.ok && restoredBody.need.active === original.active, "la necesidad vuelve a quedar como estaba");
  expect(restoredBody.need.id === target && restoredBody.need.title === original.title, "editar no cambia el identificador ni el nombre");

  const missing = await sendJson("PATCH", "/api/fundacion/necesidades", { id: "NO-EXISTE", active: false }, cookie);
  expect(missing.status === 404, "editar una necesidad que no existe responde que no existe");

  const income = await fetch(`${BASE_URL}/api/ingresos`);
  const incomeText = await income.text();
  expect(income.ok && NEEDS.every((need) => !incomeText.includes(need.title)), "los ingresos públicos no nombran las necesidades");

  console.log(`Necesidades: ${ids.join(", ")}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

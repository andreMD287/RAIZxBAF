import assert from "node:assert/strict";
import { test } from "node:test";
import type { CampaignConfig } from "../campaign/types";
import type { Need } from "../needs/types";
import { DonationError } from "../stellar/donation-tx";
import { findDestination, targetFor, type DestinationSource } from "./destination";

const FOUNDATION = "GFUNDACION";

const campaign = (id: string): CampaignConfig => ({
  id,
  title: `Campaña ${id}`,
  foundationName: "Fundación de prueba",
  program: "Programa de prueba",
  matchDonorName: "Donante de prueba",
  goalAmount: "200",
  matchAmount: "200",
  startsAt: "2026-12-12T08:00:00-05:00",
  deadline: "2026-12-13T23:59:00-05:00",
  foundationAddress: FOUNDATION,
  matchDonorAddress: "GCONTRAPARTIDA",
  verifierAddress: "GVERIFICADOR",
  resolverAddress: "GRESOLVER",
  escrowContractId: null,
  events: [],
});

const need = (id: string, active = true): Need => ({
  id,
  title: `Necesidad ${id}`,
  description: "Para qué sirve.",
  monthlyGoal: null,
  active,
  createdAt: "2026-12-12T17:00:00.000Z",
});

const source: DestinationSource = {
  campaigns: [campaign("RAIZ-001"), campaign("RAIZ-002")],
  needs: [need("ARRIENDO-LUGAR"), need("COMIDA-ANIMALES", false)],
  featured: campaign("RAIZ-002"),
};

function assertRejected(raw: unknown, code: DonationError["code"]) {
  assert.throws(
    () => findDestination(raw, source),
    (error: unknown) => error instanceof DonationError && error.code === code,
  );
}

test("sin destino, la donación va a la campaña destacada", () => {
  for (const raw of [undefined, null, "", "   ", 7]) {
    const destination = findDestination(raw, source);
    assert.equal(destination.kind, "campaign");
    assert.equal(destination.id, "RAIZ-002");
  }
});

test("GENERAL siempre recibe, se escriba como se escriba", () => {
  assert.equal(findDestination("GENERAL", source).kind, "general");
  assert.equal(findDestination(" general ", source).kind, "general");
});

test("encuentra una campaña o una necesidad por su identificador", () => {
  assert.equal(findDestination("RAIZ-001", source).kind, "campaign");
  const destination = findDestination("arriendo-lugar", source);
  assert.equal(destination.kind, "need");
  assert.equal(destination.title, "Necesidad ARRIENDO-LUGAR");
});

test("un destino que no existe se rechaza con un mensaje para el donante", () => {
  assertRejected("UTILES", "unknown_destination");
});

test("una necesidad en pausa no recibe donaciones", () => {
  assertRejected("COMIDA-ANIMALES", "destination_closed");
});

test("el pago a una campaña lleva su memo y excluye al donante de la contrapartida", () => {
  const target = targetFor(findDestination("RAIZ-001", source), FOUNDATION);
  assert.deepEqual(target, {
    foundationAddress: FOUNDATION,
    memo: "RAIZ-001",
    excludedDonors: [FOUNDATION, "GCONTRAPARTIDA"],
  });
});

test("el pago a una necesidad o general lleva su memo y solo excluye a la fundación", () => {
  assert.deepEqual(targetFor(findDestination("ARRIENDO-LUGAR", source), FOUNDATION), {
    foundationAddress: FOUNDATION,
    memo: "ARRIENDO-LUGAR",
    excludedDonors: [FOUNDATION],
  });
  assert.equal(targetFor(findDestination("GENERAL", source), FOUNDATION).memo, "GENERAL");
});

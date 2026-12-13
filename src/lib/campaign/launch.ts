import { foundation } from "../../content/foundation";
import { createTrustlessClient } from "../trustless/client";
import { deployMatchEscrow } from "../trustless/escrow";
import type { VerifierKeys } from "../verifier/run";
import { readCampaigns, writeCampaignConfig } from "./config";
import { newCampaignConfig, type CampaignDraft } from "./create";
import { nextCampaignId } from "./store";
import type { CampaignConfig } from "./types";

/** Ya hay una campaña creándose: se espera a que termine antes de empezar otra. */
export class CampaignBeingCreatedError extends Error {
  constructor() {
    super("Ya se está creando una campaña. Espera a que termine y vuelve a intentar.");
    this.name = "CampaignBeingCreatedError";
  }
}

/**
 * No hay de dónde tomar la cuenta de la fundación. El mensaje es para quien
 * llena el formulario; `detail` es para el registro del servidor y dice cómo
 * se arregla.
 */
export class FoundationUnknownError extends Error {
  readonly detail =
    'No hay ninguna campaña guardada de la cual tomar la cuenta de la fundación. Se crea con "pnpm testnet:setup".';

  constructor() {
    super("Todavía no se pueden crear campañas en este sitio. Escríbele a quien lo administra.");
    this.name = "FoundationUnknownError";
  }
}

/**
 * La marca de "hay una creación en curso" vive fuera del módulo para que
 * sobreviva cuando el servidor de desarrollo recarga el código.
 */
const lock = globalThis as typeof globalThis & { raizCreatingCampaign?: boolean };

/**
 * Crea una campaña: le asigna identificador, despliega el contrato que
 * retendrá el aporte y la guarda. El contrato lo firma el verificador, que es
 * quien después confirma la meta; el aporte lo bloquea más tarde su donante.
 *
 * Solo se crea una a la vez: el identificador sale de las campañas guardadas
 * y el contrato tarda unos segundos, así que dos a la vez tomarían el mismo.
 * Si el contrato falla, no se guarda nada.
 */
export async function launchCampaign(
  draft: CampaignDraft,
  keys: VerifierKeys,
  now: Date = new Date(),
): Promise<CampaignConfig> {
  if (lock.raizCreatingCampaign) throw new CampaignBeingCreatedError();
  lock.raizCreatingCampaign = true;
  try {
    const campaigns = await readCampaigns();
    const [existing] = campaigns;
    if (!existing) throw new FoundationUnknownError();

    const config = newCampaignConfig(draft, {
      id: nextCampaignId(campaigns),
      foundationName: existing.foundationName || foundation.name,
      foundationAddress: existing.foundationAddress,
      verifierAddress: keys.verifier.publicKey(),
      resolverAddress: keys.resolver.publicKey(),
      now,
    });

    const client = createTrustlessClient(keys.apiKey);
    const deployed = await deployMatchEscrow(client, config, keys.verifier);
    const created: CampaignConfig = { ...config, escrowContractId: deployed.contractId };
    await writeCampaignConfig(created);
    return created;
  } finally {
    lock.raizCreatingCampaign = false;
  }
}

import { Asset, Networks } from "@stellar/stellar-sdk";

/** Todo el proyecto corre en testnet: sin dinero real. */
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const FRIENDBOT_URL = "https://friendbot.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;

export const USDC_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const USDC = new Asset("USDC", USDC_ISSUER);

/** Dirección del contrato del token USDC, que es la que usa el contrato de la contrapartida. */
export const USDC_CONTRACT_ID = USDC.contractId(NETWORK_PASSPHRASE);

const EXPLORER = "https://stellar.expert/explorer/testnet";

export const explorerTxUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const explorerContractUrl = (id: string) => `${EXPLORER}/contract/${id}`;
export const explorerAccountUrl = (address: string) =>
  `${EXPLORER}/account/${address}`;

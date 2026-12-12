import { Keypair } from "@stellar/stellar-sdk";
import type { VerifierKeys } from "../verifier/run";

/** Llaves con las que el servidor mueve el aporte; null si falta alguna. */
export function verifierKeysFromEnv(): VerifierKeys | null {
  const { TRUSTLESS_API_KEY, VERIFIER_SECRET, RESOLVER_SECRET } = process.env;
  if (!TRUSTLESS_API_KEY || !VERIFIER_SECRET || !RESOLVER_SECRET) return null;
  return {
    apiKey: TRUSTLESS_API_KEY,
    verifier: Keypair.fromSecret(VERIFIER_SECRET),
    resolver: Keypair.fromSecret(RESOLVER_SECRET),
  };
}

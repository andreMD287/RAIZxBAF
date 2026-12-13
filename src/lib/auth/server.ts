import { createHash } from "node:crypto";
import { Keypair } from "@stellar/stellar-sdk";
import { cookies } from "next/headers";
import { readCampaignConfig } from "../campaign/config";
import {
  createSessionToken,
  newSession,
  readSessionToken,
  SESSION_COOKIE,
  type Session,
} from "./session";

/**
 * Lo que necesita el servidor para saber si quien pide algo es la fundación.
 * Solo se usa en rutas y páginas del servidor: aquí se leen llaves y cookies.
 */

/** Al servidor le falta la llave con la que firma: nadie puede entrar al panel hasta configurarla. */
export class ServerKeyMissingError extends Error {
  constructor() {
    super("Falta VERIFIER_SECRET en las variables del servidor.");
    this.name = "ServerKeyMissingError";
  }
}

/** Verdadero si el servidor tiene la llave con la que firma retos y sesiones. */
export function serverKeyConfigured(): boolean {
  return Boolean(process.env.VERIFIER_SECRET);
}

/** Llave con la que el servidor firma los retos de inicio de sesión y verifica metas. */
export function serverKeypair(): Keypair {
  const secret = process.env.VERIFIER_SECRET;
  if (!secret) throw new ServerKeyMissingError();
  return Keypair.fromSecret(secret);
}

/**
 * Llave con la que el servidor sella lo que entrega: las sesiones y los
 * comprobantes de las transacciones que prepara. Si no se define una propia,
 * se deriva de la del servidor.
 */
export function sessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  return createHash("sha256").update(`sesion:${serverKeypair().secret()}`).digest("hex");
}

/** Abre la sesión de la billetera que acaba de probar que es suya. */
export async function openSession(address: string): Promise<void> {
  const session = newSession(address);
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(session, sessionSecret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(session.expiresAt),
  });
}

export async function closeSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Sesión de la fundación, o null si nadie ha entrado, si la sesión venció
 * o si la billetera que entró ya no es la de la fundación.
 */
export async function foundationSession(): Promise<Session | null> {
  // Sin la llave del servidor no pudo abrirse ninguna sesión.
  if (!process.env.SESSION_SECRET && !serverKeyConfigured()) return null;
  const store = await cookies();
  const session = readSessionToken(store.get(SESSION_COOKIE)?.value, sessionSecret());
  if (!session) return null;
  const { foundationAddress } = await readCampaignConfig();
  return session.address === foundationAddress ? session : null;
}

/** Respuesta para una ruta del panel a la que llega alguien sin sesión. */
export function notSignedIn(): Response {
  return Response.json(
    { error: "Inicia sesión con la billetera de la fundación.", code: "not_signed_in" },
    { status: 401 },
  );
}

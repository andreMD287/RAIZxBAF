import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sesión de la fundación. Es un texto firmado que viaja en una cookie:
 * dice qué billetera entró y hasta cuándo vale. Nadie puede cambiarlo
 * sin la llave del servidor, así que no hace falta guardar nada más.
 */
export interface Session {
  /** Billetera con la que se inició sesión. */
  address: string;
  /** Momento en que deja de valer, en milisegundos. */
  expiresAt: number;
}

/** Una jornada de trabajo: suficiente para usar el panel sin volver a firmar. */
export const SESSION_HOURS = 8;
export const SESSION_COOKIE = "raiz_sesion";

const sign = (payload: string, secret: string) =>
  createHmac("sha256", secret).update(payload).digest("base64url");

export function createSessionToken(session: Session, secret: string): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Devuelve la sesión si el texto es auténtico y no ha vencido; si no, null. */
export function readSessionToken(
  token: string | undefined,
  secret: string,
  now: Date = new Date(),
): Session | null {
  if (!token) return null;
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (typeof session.address !== "string" || typeof session.expiresAt !== "number") return null;
    if (session.expiresAt <= now.getTime()) return null;
    return session;
  } catch {
    return null;
  }
}

export function newSession(address: string, now: Date = new Date()): Session {
  return { address, expiresAt: now.getTime() + SESSION_HOURS * 60 * 60 * 1000 };
}

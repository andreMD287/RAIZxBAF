import { readFile, writeFile } from "node:fs/promises";
import { parseStoreFile, serializeStoreFile, type StoreFile } from "./store";

/**
 * Dónde se guardan las campañas y las necesidades. Hay tres orígenes:
 *
 * 1. Una base Redis a la que se habla por HTTP, cuando el entorno trae su
 *    dirección y su llave. Es lo que usa el sitio publicado.
 * 2. El archivo local, que es lo que se usa al desarrollar.
 * 3. La semilla que viene con el código, de solo lectura: sirve para que el
 *    sitio publicado muestre datos antes de conectarle una base.
 */

/** Clave bajo la que se guarda todo en la base. */
export const STORE_KEY = "raiz:almacen";

/** El sitio está publicado sin base de datos: se puede leer, no guardar. */
export class StoreReadOnlyError extends Error {
  constructor() {
    super(
      "Todavía falta conectar la base de datos del sitio, así que por ahora no se pueden guardar cambios.",
    );
    this.name = "StoreReadOnlyError";
  }
}

/** La base de datos no respondió o rechazó la petición. */
export class StoreUnavailableError extends Error {
  constructor(detail: string) {
    super(`La base de datos del sitio no respondió: ${detail}`);
    this.name = "StoreUnavailableError";
  }
}

export interface RedisCredentials {
  url: string;
  token: string;
}

type Env = Record<string, string | undefined>;

/** Los dos juegos de nombres que usa Upstash para la dirección y la llave de la base. */
const REDIS_NAMES = [
  { url: "KV_REST_API_URL", token: "KV_REST_API_TOKEN" },
  { url: "UPSTASH_REDIS_REST_URL", token: "UPSTASH_REDIS_REST_TOKEN" },
];

/**
 * Dirección y llave de la base. Al conectar la base a un proyecto se puede
 * elegir un prefijo para sus variables (por ejemplo STORAGE_KV_REST_API_URL):
 * se aceptan con cualquier prefijo, siempre que dirección y llave compartan el mismo.
 */
export function redisCredentials(env: Env): RedisCredentials | null {
  for (const names of REDIS_NAMES) {
    for (const key of Object.keys(env)) {
      if (!key.endsWith(names.url)) continue;
      const prefix = key.slice(0, key.length - names.url.length);
      const url = env[key];
      const token = env[`${prefix}${names.token}`];
      if (url && token) return { url: url.replace(/\/+$/, ""), token };
    }
  }
  return null;
}

/** Lo mínimo que necesita un origen: leer y escribir el texto completo. */
export interface TextStorage {
  kind: "redis" | "file";
  /** El texto guardado, o null si todavía no se ha guardado nada. */
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
  /** Lanza StoreReadOnlyError si este origen no admite escrituras. */
  assertWritable(): void;
}

type Fetch = typeof fetch;

export function createRedisStorage(
  credentials: RedisCredentials,
  fetchImpl: Fetch = fetch,
): TextStorage {
  /** Envía un comando como lista, que es el formato del API REST de Upstash. */
  async function command(parts: string[]): Promise<unknown> {
    let response: Response;
    try {
      response = await fetchImpl(credentials.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${credentials.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parts),
        cache: "no-store",
      });
    } catch (cause) {
      throw new StoreUnavailableError(cause instanceof Error ? cause.message : "sin conexión");
    }
    const body = (await response.json().catch(() => null)) as
      | { result?: unknown; error?: string }
      | null;
    if (!response.ok || !body || body.error) {
      throw new StoreUnavailableError(body?.error ?? `respuesta ${response.status}`);
    }
    return body.result;
  }

  return {
    kind: "redis",
    async read() {
      const result = await command(["GET", STORE_KEY]);
      return typeof result === "string" && result.trim() ? result : null;
    },
    async write(text) {
      await command(["SET", STORE_KEY, text]);
    },
    assertWritable() {},
  };
}

/** Las dos operaciones de disco, para poder reemplazarlas en las pruebas. */
export interface FileSystem {
  readFile(path: string): Promise<string>;
  writeFile(path: string, text: string): Promise<void>;
}

const disk: FileSystem = {
  readFile: (path) => readFile(path, "utf8"),
  writeFile: (path, text) => writeFile(path, text, "utf8"),
};

const READ_ONLY_CODES = new Set(["EROFS", "EACCES", "EPERM"]);

export function createFileStorage(
  filePath: string,
  readOnly: boolean,
  files: FileSystem = disk,
): TextStorage {
  return {
    kind: "file",
    async read() {
      try {
        return await files.readFile(filePath);
      } catch {
        return null;
      }
    },
    async write(text) {
      if (readOnly) throw new StoreReadOnlyError();
      try {
        await files.writeFile(filePath, text);
      } catch (cause) {
        const code = (cause as { code?: string } | null)?.code;
        if (code && READ_ONLY_CODES.has(code)) throw new StoreReadOnlyError();
        throw cause;
      }
    },
    assertWritable() {
      if (readOnly) throw new StoreReadOnlyError();
    },
  };
}

export interface StorageOptions {
  env: Env;
  filePath: string;
  fetch?: Fetch;
  files?: FileSystem;
}

/**
 * Elige el origen: la base si el entorno la trae; si no, el archivo. En Vercel
 * el disco es de solo lectura, así que sin base el sitio no guarda nada.
 */
export function pickStorage({ env, filePath, fetch: fetchImpl, files }: StorageOptions): TextStorage {
  const credentials = redisCredentials(env);
  if (credentials) return createRedisStorage(credentials, fetchImpl);
  return createFileStorage(filePath, Boolean(env.VERCEL), files);
}

/** El almacén ya con su formato: campañas y necesidades. */
export interface Store {
  kind: TextStorage["kind"];
  /** Falso mientras no se haya guardado nada: lo que se lee entonces es la semilla. */
  exists(): Promise<boolean>;
  read(): Promise<StoreFile>;
  write(store: StoreFile): Promise<void>;
  assertWritable(): void;
}

/** Une un origen con la semilla: si no hay nada guardado, se parte de ella. */
export function openStore(storage: TextStorage, seed: StoreFile): Store {
  return {
    kind: storage.kind,
    async exists() {
      return (await storage.read()) !== null;
    },
    async read() {
      const text = await storage.read();
      return text === null ? structuredClone(seed) : parseStoreFile(text);
    },
    async write(store) {
      await storage.write(serializeStoreFile(store));
    },
    assertWritable: () => storage.assertWritable(),
  };
}

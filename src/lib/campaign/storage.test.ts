import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStoreFile, serializeStoreFile, type StoreFile } from "./store";
import {
  createFileStorage,
  createRedisStorage,
  openStore,
  pickStorage,
  redisCredentials,
  STORE_KEY,
  StoreReadOnlyError,
  StoreUnavailableError,
  type FileSystem,
} from "./storage";

const seed: StoreFile = {
  campaigns: [
    {
      id: "RAIZ-001",
      title: "Campaña de arranque",
      foundationName: "Fundación de prueba",
      program: "Programa",
      matchDonorName: "Donante",
      goalAmount: "200",
      matchAmount: "200",
      startsAt: "2026-12-12T08:00:00-05:00",
      deadline: "2026-12-13T23:59:00-05:00",
      foundationAddress: "GFUNDACION",
      matchDonorAddress: "GDONANTE",
      verifierAddress: "GVERIFICADOR",
      resolverAddress: "GRESOLVER",
      escrowContractId: null,
      events: [],
    },
  ],
  needs: [],
};

const credentials = { url: "https://base.example", token: "llave-de-prueba" };

/** Una base falsa en memoria que habla como el API REST de Upstash. */
function fakeRedis() {
  const data = new Map<string, string>();
  const calls: { url: string; authorization: string; command: string[] }[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const command = JSON.parse(String(init?.body)) as string[];
    const headers = init?.headers as Record<string, string>;
    calls.push({ url: String(url), authorization: headers.Authorization, command });
    const [name, key, value] = command;
    if (name === "GET") return Response.json({ result: data.get(key) ?? null });
    if (name === "SET") {
      data.set(key, value);
      return Response.json({ result: "OK" });
    }
    return Response.json({ error: "ERR unknown command" }, { status: 400 });
  }) as typeof fetch;
  return { data, calls, fetchImpl };
}

/** Un disco falso en memoria; `locked` simula un disco de solo lectura. */
function fakeDisk(initial: Record<string, string> = {}, locked = false) {
  const files = new Map(Object.entries(initial));
  const disk: FileSystem = {
    async readFile(path) {
      const text = files.get(path);
      if (text === undefined) throw Object.assign(new Error("no existe"), { code: "ENOENT" });
      return text;
    },
    async writeFile(path, text) {
      if (locked) throw Object.assign(new Error("solo lectura"), { code: "EROFS" });
      files.set(path, text);
    },
  };
  return { files, disk };
}

test("las credenciales de la base se leen con cualquiera de los dos juegos de nombres", () => {
  assert.deepEqual(
    redisCredentials({ KV_REST_API_URL: "https://a.example/", KV_REST_API_TOKEN: "t1" }),
    { url: "https://a.example", token: "t1" },
  );
  assert.deepEqual(
    redisCredentials({ UPSTASH_REDIS_REST_URL: "https://b.example", UPSTASH_REDIS_REST_TOKEN: "t2" }),
    { url: "https://b.example", token: "t2" },
  );
  assert.equal(redisCredentials({ KV_REST_API_URL: "https://a.example" }), null);
  assert.equal(redisCredentials({}), null);
});

test("las credenciales de la base se aceptan con el prefijo que se haya elegido al conectarla", () => {
  assert.deepEqual(
    redisCredentials({
      STORAGE_KV_REST_API_URL: "https://c.example",
      STORAGE_KV_REST_API_TOKEN: "t3",
      STORAGE_KV_REST_API_READ_ONLY_TOKEN: "solo-lectura",
    }),
    { url: "https://c.example", token: "t3" },
  );
  // La dirección de una base y la llave de otra no se mezclan.
  assert.equal(
    redisCredentials({ UNA_KV_REST_API_URL: "https://d.example", OTRA_KV_REST_API_TOKEN: "t4" }),
    null,
  );
  // La llave de solo lectura no sirve para guardar.
  assert.equal(
    redisCredentials({ KV_REST_API_URL: "https://e.example", KV_REST_API_READ_ONLY_TOKEN: "t5" }),
    null,
  );
});

test("con la base vacía se leen los datos de arranque y no cuenta como guardado", async () => {
  const redis = fakeRedis();
  const store = openStore(createRedisStorage(credentials, redis.fetchImpl), seed);
  assert.equal(await store.exists(), false);
  assert.deepEqual(await store.read(), seed);
  assert.deepEqual(redis.calls[0], {
    url: "https://base.example",
    authorization: "Bearer llave-de-prueba",
    command: ["GET", STORE_KEY],
  });
});

test("lo que se escribe en la base se vuelve a leer igual", async () => {
  const redis = fakeRedis();
  const store = openStore(createRedisStorage(credentials, redis.fetchImpl), seed);
  const changed: StoreFile = {
    ...seed,
    needs: [
      {
        id: "ARRIENDO",
        title: "Arriendo",
        description: "El lugar donde funciona la fundación.",
        monthlyGoal: "300",
        active: true,
        createdAt: "2026-12-12T10:00:00-05:00",
      },
    ],
  };
  await store.write(changed);
  assert.equal(await store.exists(), true);
  assert.deepEqual(await store.read(), changed);
  assert.deepEqual(parseStoreFile(redis.data.get(STORE_KEY)!), changed);
  // Leer los datos de arranque no los modifica para la siguiente lectura.
  assert.equal(seed.needs.length, 0);
});

test("si la base no responde se avisa con un error propio", async () => {
  const down = (async () => {
    throw new Error("fetch failed");
  }) as unknown as typeof fetch;
  const store = openStore(createRedisStorage(credentials, down), seed);
  await assert.rejects(store.read(), StoreUnavailableError);
  await assert.rejects(store.write(seed), StoreUnavailableError);
});

test("si la base rechaza la llave se avisa con un error propio", async () => {
  const rejected = (async () =>
    Response.json({ error: "WRONGPASS invalid password" }, { status: 401 })) as unknown as typeof fetch;
  const store = openStore(createRedisStorage(credentials, rejected), seed);
  await assert.rejects(store.read(), /WRONGPASS/);
});

test("en local, sin archivo, se leen los datos de arranque y escribir crea el archivo", async () => {
  const { files, disk } = fakeDisk();
  const storage = pickStorage({ env: {}, filePath: "datos.json", files: disk });
  const store = openStore(storage, seed);
  assert.equal(storage.kind, "file");
  assert.equal(await store.exists(), false);
  assert.deepEqual(await store.read(), seed);
  store.assertWritable();
  await store.write(seed);
  assert.equal(files.get("datos.json"), serializeStoreFile(seed));
  assert.equal(await store.exists(), true);
});

test("publicado sin base se leen los datos de arranque y escribir se rechaza", async () => {
  const { files, disk } = fakeDisk();
  const storage = pickStorage({ env: { VERCEL: "1" }, filePath: "datos.json", files: disk });
  const store = openStore(storage, seed);
  assert.deepEqual(await store.read(), seed);
  assert.throws(() => store.assertWritable(), StoreReadOnlyError);
  await assert.rejects(store.write(seed), StoreReadOnlyError);
  assert.equal(files.size, 0);
});

test("un disco que no deja escribir se trata como solo lectura", async () => {
  const { disk } = fakeDisk({}, true);
  const store = openStore(createFileStorage("datos.json", false, disk), seed);
  await assert.rejects(store.write(seed), StoreReadOnlyError);
});

test("publicado con base se usa la base y sí se puede escribir", async () => {
  const redis = fakeRedis();
  const storage = pickStorage({
    env: { VERCEL: "1", KV_REST_API_URL: credentials.url, KV_REST_API_TOKEN: credentials.token },
    filePath: "datos.json",
    fetch: redis.fetchImpl,
  });
  assert.equal(storage.kind, "redis");
  const store = openStore(storage, seed);
  store.assertWritable();
  await store.write(seed);
  assert.equal(redis.data.has(STORE_KEY), true);
});

test("el archivo local manda sobre los datos de arranque", async () => {
  const local: StoreFile = { campaigns: [{ ...seed.campaigns[0], title: "La del archivo" }], needs: [] };
  const { disk } = fakeDisk({ "datos.json": serializeStoreFile(local) });
  const store = openStore(pickStorage({ env: {}, filePath: "datos.json", files: disk }), seed);
  assert.equal((await store.read()).campaigns[0].title, "La del archivo");
});

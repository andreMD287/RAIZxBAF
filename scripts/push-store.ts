/**
 * Lleva las campañas y necesidades del archivo local a la base de datos del
 * sitio publicado. Sirve la primera vez que se conecta la base, para que el
 * sitio arranque con lo mismo que se tiene en el computador.
 *
 * Uso: pnpm store:push            (no toca una base que ya tiene datos)
 *      pnpm store:push --reemplazar
 *
 * Necesita en el entorno o en .env.local la dirección y la llave de la base:
 * KV_REST_API_URL y KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL y
 * UPSTASH_REDIS_REST_TOKEN). Se copian de la base en Vercel.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { CAMPAIGN_CONFIG_FILE } from "../src/lib/campaign/config";
import { parseStoreFile, serializeStoreFile, type StoreFile } from "../src/lib/campaign/store";
import { createRedisStorage, redisCredentials } from "../src/lib/campaign/storage";
import { ENV_FILE, loadEnvFile } from "./lib/env";

const describe = (store: StoreFile) =>
  `${store.campaigns.length} campaña(s) [${store.campaigns.map((item) => item.id).join(", ")}] y ` +
  `${store.needs.length} necesidad(es) [${store.needs.map((item) => item.id).join(", ")}]`;

async function main(): Promise<void> {
  loadEnvFile();
  const replace = process.argv.includes("--reemplazar");

  const credentials = redisCredentials(process.env);
  if (!credentials) {
    throw new Error(
      `Faltan la dirección y la llave de la base. Agrega KV_REST_API_URL y KV_REST_API_TOKEN ` +
        `a ${ENV_FILE} (se copian de la base en Vercel, pestaña Storage) y vuelve a correr el comando.`,
    );
  }

  const file = path.join(process.cwd(), CAMPAIGN_CONFIG_FILE);
  if (!existsSync(file)) {
    throw new Error(`No existe ${CAMPAIGN_CONFIG_FILE}: no hay nada local que subir.`);
  }
  const local = parseStoreFile(readFileSync(file, "utf8"));

  const storage = createRedisStorage(credentials);
  console.log(`Base: ${new URL(credentials.url).host}`);

  const remoteText = await storage.read();
  if (remoteText !== null) {
    console.log(`La base ya tiene ${describe(parseStoreFile(remoteText))}.`);
    if (!replace) {
      console.log("No se cambió nada. Para reemplazarla por lo local: pnpm store:push --reemplazar");
      return;
    }
  }

  await storage.write(serializeStoreFile(local));
  const saved = await storage.read();
  if (saved === null) throw new Error("La base no devolvió lo que se acaba de guardar.");
  console.log(`Guardado en la base: ${describe(parseStoreFile(saved))}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

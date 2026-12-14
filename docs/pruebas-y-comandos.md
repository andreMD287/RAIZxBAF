# Pruebas y comandos

## Cómo se comprueba que funciona

| Revisión | Comando | Resultado actual |
| --- | --- | --- |
| Pruebas de las reglas | `pnpm test` | 196 pruebas, 196 pasan |
| Tipos | `pnpm typecheck` | Sin errores |
| Estilo | `pnpm lint` | Sin errores |
| Compilación | `pnpm build` | Compila |

Las pruebas usan el ejecutor de Node (`tsx --test`) y no necesitan red: toda la lógica está en funciones puras de `src/lib`, separadas de la pantalla y de los servicios externos.

## Qué cubren las pruebas

| Área | Archivo | Pruebas | Qué vigila |
| --- | --- | --- | --- |
| Estados de la campaña | `src/lib/campaign/status.test.ts` | 7 | Cuándo una campaña está abierta, cumplida, vencida, entregada o devuelta, y qué acción corresponde. |
| Aplicación automática de la regla | `src/lib/verifier/settle.test.ts` | 8 | Qué campañas se liquidan y el tiempo mínimo entre intentos. |
| Donaciones que cuentan para la meta | `src/lib/stellar/donations.test.ts` | 6 | Memo, plazo, moneda y billeteras excluidas. |
| Armado y validación de la donación | `src/lib/stellar/donation-tx.test.ts` | 9 | Que solo se reenvíe un pago de USDC a la fundación con su memo. |
| Mensajes cuando la red rechaza | `src/lib/stellar/donation-http.test.ts` | 6 | Que cada rechazo se explique en palabras de la persona. |
| Clasificación de ingresos | `src/lib/stellar/income.test.ts` | 9 | Campaña, general, necesidad, contrapartida y otros. |
| Estado de la billetera | `src/lib/stellar/wallet-status.test.ts` | 5 | Cuenta inexistente, sin USDC activado o lista. |
| Destinos de una donación | `src/lib/donations/destination.test.ts` | 7 | `GENERAL`, campañas y necesidades en pausa. |
| Comprobante del bloqueo del aporte | `src/lib/match/ticket.test.ts` | 6 | Que no se pueda cambiar la transacción preparada. |
| Sesión con billetera | `src/lib/auth/auth.test.ts` | 9 | Reto SEP-10, firma, vencimiento y cookie alterada. |
| Crear una campaña | `src/lib/campaign/create.test.ts` | 11 | Montos, plazos válidos y fechas que no existen. |
| Editar textos de una campaña | `src/lib/campaign/edit.test.ts` | 6 | Límites de cada texto. |
| Campaña destacada | `src/lib/campaign/featured.test.ts` | 6 | Cuál se muestra en el inicio. |
| Medidor de la campaña | `src/lib/campaign/meter.test.ts` | 9 | Tramos, avance y total si se cumple la meta. |
| Almacén | `src/lib/campaign/storage.test.ts` y `store.test.ts` | 27 | Redis, archivo local, datos de arranque y solo lectura. |
| Necesidades internas | `src/lib/needs/rules.test.ts` y `build.test.ts` | 24 | Identificadores, validación y pausa. |
| Ingresos | `src/lib/income/*.test.ts` | 15 | Vista, versión pública sin necesidades y exportación CSV. |
| Resumen del panel | `src/lib/panel/overview.test.ts` | 11 | Recibido en el mes, pendientes e ingresos por día. |
| Tasa en pesos | `src/lib/rates/cop.test.ts` | 6 | Valores creíbles y redondeo. |
| Billeteras ofrecidas | `src/lib/wallet/kit.test.ts` | 3 | Cuáles se muestran y en qué orden. |
| Errores públicos | `src/lib/http/public-error.test.ts` | 3 | Que el detalle técnico no llegue a la pantalla. |
| Datos de arranque | `src/content/seed.test.ts` | 3 | Que la campaña inicial diga para qué es y no traiga cifras viejas. |

## Pruebas de punta a punta en la red de pruebas

Estos comandos mueven USDC de prueba de verdad. Necesitan `.env.local` (lo crea `pnpm testnet:setup`) y `TRUSTLESS_API_KEY`.

| Comando | Qué recorre | Necesita `pnpm dev` |
| --- | --- | --- |
| `pnpm escrow:smoke` | El contrato completo con 1 USDC en un contrato aparte: crear, bloquear, verificar y entregar. | No |
| `pnpm campaign:smoke` | Una campaña nueva de punta a punta: la fundación la crea en el panel, el aliado bloquea el aporte, la comunidad dona hasta la meta y el verificador libera. | Sí |
| `pnpm panel:smoke` | La entrada de la fundación: reto, firma, sesión y lectura del panel. Comprueba que sin sesión no se entra. | Sí |
| `pnpm needs:smoke` | Las necesidades internas: crear, validar, pausar y reactivar. | Sí |

Las transacciones que dejaron estas pruebas están en [evidencia-testnet.md](evidencia-testnet.md).

## Todos los comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo en `http://localhost:3000`. |
| `pnpm build` y `pnpm start` | Compila y sirve la versión de producción. |
| `pnpm test` | Pruebas de las reglas. |
| `pnpm typecheck` y `pnpm lint` | Revisión de tipos y de estilo. |
| `pnpm testnet:setup` | Crea las billeteras de prueba, les pone XLM y USDC de prueba, y escribe `.env.local` y la campaña local. Se puede repetir: solo hace lo que falte. |
| `pnpm campaign:create` | Crea el contrato de la campaña local y deposita la contrapartida. |
| `pnpm campaign:status [--json]` | Estado de la campaña leyendo las donaciones de la red. |
| `pnpm campaign:donate <monto> [1\|2] [destino] [--sitio]` | Dona desde una billetera de prueba de la comunidad. |
| `pnpm campaign:verify` | Verifica la meta y entrega o devuelve el aporte. |
| `pnpm store:push [--reemplazar]` | Lleva las campañas y necesidades del archivo local al almacén del sitio publicado. |

## Variables de entorno

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `VERIFIER_SECRET` | Sí | Llave del servidor: sesiones, creación de contratos, aprobación y liberación. |
| `RESOLVER_SECRET` | Sí | Llave que devuelve el aporte cuando vence un plazo. |
| `TRUSTLESS_API_KEY` | Sí | Acceso a la API de Trustless Work. Se obtiene en su panel. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | En el sitio publicado | Almacén de campañas y necesidades (Upstash Redis). También se aceptan `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`, con cualquier prefijo. |
| `SESSION_SECRET` | No | Llave para sellar sesiones. Si falta, se deriva de `VERIFIER_SECRET`. |
| `FOUNDATION_SECRET`, `MATCH_DONOR_SECRET`, `COMMUNITY_1_SECRET`, `COMMUNITY_2_SECRET` | Solo en desarrollo | Billeteras de prueba que usan los scripts. El sitio publicado no las necesita. |

Ninguna se versiona: `.env*` está en `.gitignore`.

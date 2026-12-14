# Custodia del aporte con Trustless Work

Este documento explica cómo la plataforma usa [Trustless Work](https://www.trustlesswork.com) para cumplir el reto *Donación que se libera por metas*: quién firma cada paso, qué se le pide al contrato y cómo se comprueba en la red.

## Resumen

- Cada campaña con contrapartida tiene **su propio contrato de custodia** en Stellar (Soroban), creado con la API de Trustless Work. El tipo de contrato es *single-release*: un solo pago al final.
- El contrato guarda **solo el aporte del aliado** (la contrapartida). Las donaciones de la comunidad no pasan por el contrato: van directo a la cuenta de la fundación.
- El contrato tiene **un único hito**: que la comunidad done la meta antes del plazo.
- Si el hito se cumple, el contrato entrega el aporte a la fundación. Si el plazo vence sin cumplirlo, el contrato lo devuelve al aliado.
- Trustless Work cobra **0,3 %** del monto que sale del contrato, tanto al entregarlo como al devolverlo (medido en la red de pruebas, ver [Comisión](#comisión)).

Código: [`src/lib/trustless/`](../src/lib/trustless), [`src/lib/verifier/`](../src/lib/verifier), [`src/lib/match/`](../src/lib/match) y [`src/lib/campaign/launch.ts`](../src/lib/campaign/launch.ts).

## Conexión con la API

| Dato | Valor |
| --- | --- |
| Dirección de la API (red de pruebas) | `https://dev.api.trustlesswork.com` |
| Autenticación | Cabecera `x-api-key` con la variable `TRUSTLESS_API_KEY` |
| Cliente | [`src/lib/trustless/client.ts`](../src/lib/trustless/client.ts) |

Cada acción sigue el mismo patrón, implementado en `signAndSend`:

1. El servidor le pide la acción a la API de Trustless Work.
2. La API responde una **transacción sin firmar** (XDR).
3. La firma quien tiene el rol que corresponde: el servidor con su llave, o el aliado con su billetera en el navegador.
4. La transacción firmada se envía a la red por `POST /helper/send-transaction`.

Trustless Work nunca recibe llaves privadas.

## Roles del contrato

Los roles se asignan al crear el contrato, en `rolesFor` de [`src/lib/trustless/escrow.ts`](../src/lib/trustless/escrow.ts).

| Rol en Trustless Work | Quién lo tiene | Para qué |
| --- | --- | --- |
| `receiver` | Cuenta de la fundación | Recibe el aporte si se cumple la meta. Queda fijo al crear el contrato. |
| `approver` | Verificador (llave del servidor, `VERIFIER_SECRET`) | Aprueba el hito cuando la meta está cumplida. |
| `serviceProvider` | Verificador | Marca el hito como completado y adjunta la evidencia. |
| `releaseSigner` | Verificador | Firma la entrega del aporte. |
| `platformAddress` | Verificador | Cuenta de la plataforma. La comisión de plataforma es `0`. |
| `disputeResolver` | Resolver (segunda llave del servidor, `RESOLVER_SECRET`) | Único que puede devolver el aporte al aliado. |

Quien pone el aporte (el aliado) no tiene ningún rol: solo deposita. La fundación solo recibe: nunca firma nada sobre el contrato y no puede sacar el dinero.

## Ciclo de vida de una campaña

```mermaid
sequenceDiagram
    participant F as Fundación (panel)
    participant S as Servidor
    participant TW as API Trustless Work
    participant C as Contrato de custodia
    participant A as Aliado (billetera)
    participant D as Comunidad (billeteras)

    F->>S: Crear campaña (meta, aporte, plazo)
    S->>TW: POST /deployer/single-release
    TW-->>S: transacción sin firmar
    S->>C: firma el verificador y se crea el contrato
    A->>S: Abre el enlace /aporte/{id} y conecta su billetera
    S->>TW: POST /escrow/single-release/fund-escrow
    TW-->>A: transacción sin firmar
    A->>C: firma y deposita el aporte
    D->>F: Donan USDC directo a la cuenta de la fundación (memo = id de la campaña)
    S->>S: Lee los pagos en Horizon y decide
    alt Meta cumplida a tiempo
        S->>C: completar hito, aprobar hito, liberar fondos
        C->>F: aporte menos 0,3 %
    else Plazo vencido sin meta
        S->>C: abrir disputa (verificador) y resolverla (resolver)
        C->>A: aporte menos 0,3 %
    end
```

### 1. Crear la campaña y su contrato

- Ruta: `POST /api/fundacion/campanas` (solo con sesión de la fundación).
- Función: `launchCampaign` → `deployMatchEscrow`.
- Llamada: `POST /deployer/single-release`, firmada por el verificador.

Campos que se envían:

| Campo | Valor |
| --- | --- |
| `engagementId` | Identificador de la campaña (`RAIZ-001`, `RAIZ-002`, …). Es también el memo de sus donaciones. |
| `title`, `description` | Nombre de la campaña y «Contrapartida de N USDC para la fundación». |
| `roles` | Los de la tabla anterior. |
| `amount` | Monto del aporte de contrapartida. |
| `platformFee` | `0`. |
| `milestones` | Un solo hito: «La comunidad dona N USDC a la fundación antes de {plazo}». |
| `trustline` | USDC de la red de pruebas, identificado por su emisor. |

Reglas del servidor en este paso:

- Antes de crear el contrato se comprueba que el almacén admite escrituras. Si no se va a poder guardar la campaña, no se crea nada en la red.
- Solo se crea una campaña a la vez (el identificador sale de las campañas guardadas).
- Si el contrato falla, la campaña no se guarda.
- La meta, el aporte y el plazo no se pueden editar después: son la regla con la que la gente decide donar.

### 2. El aliado bloquea el aporte

- Página: `/aporte/{id}`, un enlace que la fundación le envía al aliado.
- Rutas: `POST /api/aporte/preparar` y `POST /api/aporte/enviar`.
- Funciones: `prepareLock` y `submitLock` en [`src/lib/match/lock.ts`](../src/lib/match/lock.ts).
- Llamada: `POST /escrow/single-release/fund-escrow`, firmada **por la billetera del aliado** en su navegador.

Comprobaciones antes de armar la transacción:

- La campaña existe, tiene contrato, no ha vencido y su aporte todavía no está bloqueado.
- La billetera no es la de la fundación (quien recibe no puede ser quien pone el aporte).
- La billetera existe en la red, tiene USDC activado y saldo suficiente.

Comprobaciones al recibir la transacción firmada:

- El servidor entrega, junto con la transacción, un **comprobante sellado** (HMAC-SHA-256 de campaña, hash de la transacción y billetera). Al volver firmada, el hash debe coincidir: el servidor solo envía la transacción que él mismo preparó.
- El aporte solo se marca como bloqueado cuando **Horizon confirma** la transacción (hasta 8 consultas, una cada 1,5 s). Si la red no responde, no se afirma nada y no se invita a repetir a ciegas.
- Solo se procesa un bloqueo a la vez por campaña, para no depositar dos veces.

Mientras el aporte no esté bloqueado, la campaña no recibe donaciones para su meta.

### 3. La comunidad dona

Las donaciones son pagos normales de USDC a la cuenta de la fundación, con el identificador de la campaña en el memo. Están descritas en [stellar.md](stellar.md). El contrato no interviene.

### 4. Se aplica la regla

La decisión está en dos funciones puras, con pruebas, en [`src/lib/campaign/status.ts`](../src/lib/campaign/status.ts):

| Situación leída de la red | Estado (`deriveStatus`) | Acción (`decideAction`) |
| --- | --- | --- |
| El aporte ya se entregó | `released` | Ninguna |
| El aporte ya se devolvió | `refunded` | Ninguna |
| Donado ≥ meta | `goal_met` | `release`: entregar a la fundación |
| Plazo vencido y donado < meta | `expired` | `refund`: devolver al aliado |
| Ninguna de las anteriores | `open` | `wait` |
| El aporte nunca se bloqueó | cualquiera | `wait` |

Solo cuentan para la meta las donaciones hechas **antes del plazo**, así que una meta cumplida a tiempo sigue cumplida aunque la revisión corra después.

**Meta cumplida** (`releaseMatch`), tres transacciones firmadas por el verificador:

| Paso | Llamada | Qué hace |
| --- | --- | --- |
| 1 | `POST /escrow/single-release/change-milestone-status` | Marca el hito como `completed` y escribe la evidencia. |
| 2 | `POST /escrow/single-release/approve-milestone` | Aprueba el hito. |
| 3 | `POST /escrow/single-release/release-funds` | El contrato paga a la fundación. |

La evidencia que queda escrita en el hito tiene esta forma:

```text
Recaudado 200 de 200 USDC en 14 donaciones con memo RAIZ-001.
Fuente: https://horizon-testnet.stellar.org/accounts/{cuenta de la fundación}/payments?join=transactions
```

**Plazo vencido** (`refundMatch`), dos transacciones:

| Paso | Llamada | Firma | Qué hace |
| --- | --- | --- | --- |
| 1 | `POST /escrow/single-release/dispute-escrow` | Verificador | Abre la disputa sobre el contrato. |
| 2 | `POST /escrow/single-release/resolve-dispute` | Resolver | Reparte el saldo: todo a la billetera del aliado. |

## La regla se aplica sola

Nadie tiene que oprimir un botón. Implementación en [`src/lib/verifier/settle.ts`](../src/lib/verifier/settle.ts):

- Cada visita a `GET /api/campanas` (la consulta que hace el sitio al abrirse y cada 8 segundos) revisa si alguna campaña con aporte bloqueado está en `goal_met` o `expired`. Si la hay, el servidor responde primero y después aplica la regla (`after()` de Next.js).
- Una tarea programada en [`vercel.json`](../vercel.json) llama a la misma ruta una vez al día (05:10 UTC), aunque nadie abra el sitio.
- El panel conserva un botón para pedirlo a mano (`POST /api/fundacion/verificar`). Pedirlo antes de tiempo no cambia nada: decide la regla, no quien llama.

Protecciones para no mover el dinero dos veces ni dejar nada a medias:

| Protección | Detalle |
| --- | --- |
| Faltan llaves | Sin `TRUSTLESS_API_KEY`, `VERIFIER_SECRET` y `RESOLVER_SECRET` no se intenta nada. |
| Almacén de solo lectura | Si no se puede anotar el resultado, el aporte no se mueve. |
| Reintentos | Mínimo 3 minutos entre dos intentos sobre la misma campaña (`SETTLE_RETRY_MS`). |
| Simultaneidad | Una campaña que este servidor ya está moviendo no se vuelve a tomar. |
| Eventos únicos | `match_locked`, `match_released` y `match_refunded` se anotan una sola vez, cada uno con el enlace a su transacción. |
| Fallos | Nunca interrumpen la respuesta al visitante: quedan en el registro y se reintenta después. |

## Comisión

| Operación | Monto en el contrato | Recibe el destinatario | Comisión de Trustless Work |
| --- | --- | --- | --- |
| Entrega a la fundación (campaña de prueba) | 1 USDC | 0,997 USDC | 0,003 USDC |
| Devolución al aliado (`RAIZ-001`) | 200 USDC | 199,4 USDC | 0,6 USDC |

- La comisión es del **0,3 %** en los dos casos. La constante está en [`src/lib/trustless/fee.ts`](../src/lib/trustless/fee.ts) y el sitio la muestra al calcular cuánto recibe la fundación si se cumple la meta.
- La plataforma no cobra comisión propia (`platformFee: 0`).
- Las donaciones de la comunidad no pagan esta comisión, porque no pasan por el contrato.

Las transacciones de las dos filas están en [evidencia-testnet.md](evidencia-testnet.md).

## Límites conocidos

- **El contrato no lee las donaciones.** Quien comprueba la meta es el verificador del servidor, que lee los pagos en Horizon y deja la evidencia escrita en el hito. Cualquiera puede repetir esa consulta con el enlace de la evidencia.
- **Las llaves del verificador y del resolver las tiene el servidor.** Viven solo en variables de entorno. Para producción, el paso siguiente es que el resolver sea una entidad distinta de quien opera la plataforma.
- **La devolución no es del 100 %.** El aliado recupera su aporte menos el 0,3 % de Trustless Work.
- **Todo corre en la red de pruebas.** La dirección de la API y el emisor de USDC son los de pruebas; pasar a la red principal es cambiar esas constantes y las llaves.

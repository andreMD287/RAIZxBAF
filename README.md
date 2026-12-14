# Semillas de Amor: dona y mira a dónde llega

Plataforma de donaciones para la **Fundación Semillas de Amor** (La Calera, Cundinamarca), construida sobre **Stellar** con custodia de **Trustless Work**, para la hackathon **Raíz: Construye para donar**, en el reto ***Donación que se libera por metas***.

| | |
| --- | --- |
| **Sitio publicado** | https://rai-zx-baf.vercel.app |
| **Video de la presentación y el demo** | https://youtu.be/ZFJyf6qUN-8 |
| **Documentación técnica** | [`docs/`](docs/README.md) |
| **Evidencia en la red** | [`docs/evidencia-testnet.md`](docs/evidencia-testnet.md) |
| **Red** | Stellar testnet (red de pruebas), con USDC de prueba |
| **Autor** | André Landinez |

El sitio está en **versión piloto**: corre en la red de pruebas de Stellar y no usa dinero real. No guarda ni escribe en la red datos de niños, familias ni donantes; de quien dona solo se ve la dirección pública de su billetera.

## Resumen

**El problema.** Quien dona a una fundación pequeña no ve a dónde llega su dinero. Y quien quiere ofrecer una contrapartida («pongo 200 si la comunidad junta 200») no tiene cómo garantizar que su aporte solo se entregue si la meta se cumple, ni cómo recuperarlo si no.

**La solución.** Un sitio con dos caras:

- **Para quien dona:** dona USDC con su billetera, sin crear cuenta, y recibe como comprobante la transacción misma. En *Transparencia* ve todo lo que ha recibido la fundación, ingreso por ingreso.
- **Para la fundación:** un panel para ver sus ingresos, crear campañas con contrapartida y descargar su contabilidad. Entra firmando con su billetera, sin usuario ni contraseña.

**Lo que lo hace confiable.**

1. **Las cifras se leen de la red.** El sitio no guarda montos: los calcula en cada consulta leyendo la cuenta de la fundación en Stellar. Nadie las puede maquillar.
2. **El aporte de contrapartida queda en un contrato de custodia de Trustless Work.** Ni el aliado ni la fundación lo pueden mover.
3. **La regla se aplica sola.** Si la comunidad cumple la meta a tiempo, el contrato entrega el aporte a la fundación. Si el plazo vence, lo devuelve al aliado. Nadie oprime un botón.

## Cómo cumple el reto

Reto: *Donación que se libera por metas*.

| Lo que pide el reto | Cómo lo resuelve la plataforma | Dónde verlo |
| --- | --- | --- |
| Una donación condicionada a una meta | El aporte de contrapartida de cada campaña se deposita en un contrato de custodia con un único hito: que la comunidad done la meta antes del plazo. | [`docs/trustless-work.md`](docs/trustless-work.md) |
| Que la meta se pueda verificar | La meta se mide con pagos reales de USDC a la cuenta de la fundación, identificados por el memo de la campaña. La evidencia queda escrita en el contrato con el enlace para repetir la consulta. | [`src/lib/stellar/donations.ts`](src/lib/stellar/donations.ts) |
| Que el dinero se libere al cumplirla | El servidor completa y aprueba el hito, y el contrato paga a la fundación. | [`src/lib/trustless/escrow.ts`](src/lib/trustless/escrow.ts) |
| Qué pasa si no se cumple | Al vencer el plazo el contrato devuelve el aporte al aliado. | [`src/lib/verifier/`](src/lib/verifier) |
| Que funcione en la red de pruebas | Una campaña completa recorrió su ciclo en testnet: bloqueo de 200 USDC, donaciones, vencimiento y devolución. | [`docs/evidencia-testnet.md`](docs/evidencia-testnet.md) |

## Qué puede hacer cada persona

**Quien dona**

- Dona USDC con su billetera de Stellar (Freighter, xBull, LOBSTR o Albedo), sin crear cuenta. Antes de enviar ve su saldo y el equivalente aproximado en pesos, y al terminar recibe su comprobante.
- Elige para qué: «Donde más se necesite» o una campaña con contrapartida.
- Si nunca ha usado una billetera, la página **Cómo donar** lo lleva paso a paso.
- Conoce a la fundación con sus datos reales (NIT, dirección, contacto y cifras), tomados de su [sitio oficial](https://semillasdeamor.com.co), y ve en pesos en qué se convierte su donación.
- Ve en **Transparencia** todo lo que ha recibido la fundación y en **Mis donaciones** lo que ha dado, cada ingreso con su comprobante en un explorador público.

**La fundación**

- Entra al panel confirmando con la billetera de la organización. No hay usuario ni contraseña, y la pantalla de entrada no revela cuál es esa billetera.
- Ve un resumen con el saldo, lo recibido en el mes, los pendientes y los ingresos por día.
- Crea campañas con contrapartida, con un paso de confirmación antes de cada acción que no se puede deshacer.
- Filtra sus ingresos por mes y por destino, y los descarga para la contabilidad.
- Lleva la lista de lo que paga todo el año (arriendo, comida). Es interna: quien dona no la ve.

**El aliado que pone la contrapartida**

- Recibe un enlace de la fundación y bloquea su aporte en el contrato con su propia billetera. La fundación nunca toca ese dinero.

## Cómo funciona una campaña con contrapartida

Alguien se compromete a donar un monto si la comunidad junta otro antes de una fecha.

```mermaid
flowchart LR
    A[La fundación crea la campaña<br/>meta, aporte y plazo] --> B[Se crea el contrato de custodia<br/>Trustless Work]
    B --> C[El aliado bloquea su aporte<br/>con su billetera]
    C --> D[La comunidad dona directo<br/>a la fundación]
    D --> E{¿Meta cumplida<br/>antes del plazo?}
    E -- Sí --> F[El contrato entrega el aporte<br/>a la fundación]
    E -- No --> G[El contrato devuelve el aporte<br/>al aliado]
```

1. **La fundación crea la campaña** en el panel: meta, aporte y plazo. El servidor abre un contrato de custodia de [Trustless Work](https://www.trustlesswork.com) en Stellar.
2. **El aliado bloquea su aporte** en ese contrato con su propia billetera, desde un enlace que le envía la fundación.
3. **La comunidad dona** directo a la cuenta de la fundación. Cada donación lleva en su memo el identificador de la campaña. Estas donaciones llegan completas y no dependen del resultado.
4. **Se aplica la regla.** Si la meta se cumple a tiempo, el contrato entrega el aporte a la fundación. Si el plazo vence sin cumplirla, lo devuelve al aliado. En los dos casos Trustless Work descuenta su comisión de 0,3 %.

La meta, el aporte y el plazo no se pueden cambiar después de crear la campaña: son la regla con la que la gente decide donar.

La regla se aplica sola. Cada vez que alguien abre el sitio, y una vez al día aunque nadie lo abra (tarea programada en [`vercel.json`](vercel.json)), el servidor revisa las campañas: si una ya cumplió la meta entrega su aporte, y si venció lo devuelve. El panel conserva un botón para pedirlo a mano si algo falla.

## Uso de Stellar y de Trustless Work

| Pieza | Para qué se usa | Código |
| --- | --- | --- |
| **Pagos en USDC** | Cada donación es un pago de USDC de la billetera de la persona a la cuenta de la fundación. | [`src/lib/stellar/donation-tx.ts`](src/lib/stellar/donation-tx.ts) |
| **Memo de la transacción** | Dice para qué es la donación: `GENERAL` o el identificador de la campaña (`RAIZ-001`). | [`src/lib/donations/`](src/lib/donations) |
| **Horizon** | Fuente de todas las cifras: ingresos, avance de la meta, saldo. | [`src/lib/stellar/donations.ts`](src/lib/stellar/donations.ts), [`income.ts`](src/lib/stellar/income.ts) |
| **Stellar Wallets Kit** | Conectar la billetera y firmar. Las llaves nunca salen de la billetera. | [`src/lib/wallet/kit.ts`](src/lib/wallet/kit.ts) |
| **SEP-10** | Inicio de sesión de la fundación firmando un reto con su billetera. | [`src/lib/auth/`](src/lib/auth) |
| **Trustless Work** (contrato *single-release* sobre Soroban) | Custodia del aporte de contrapartida: crear el contrato, depositar, aprobar el hito, liberar o devolver. | [`src/lib/trustless/`](src/lib/trustless) |
| **Explorador público** | Comprobante de cada donación y del contrato. | [`src/lib/stellar/network.ts`](src/lib/stellar/network.ts) |

Llamadas a la API de Trustless Work (`https://dev.api.trustlesswork.com`):

| Momento | Llamada | Quién firma |
| --- | --- | --- |
| Crear la campaña | `POST /deployer/single-release` | Verificador (servidor) |
| Bloquear el aporte | `POST /escrow/single-release/fund-escrow` | El aliado, con su billetera |
| Meta cumplida | `change-milestone-status` → `approve-milestone` → `release-funds` | Verificador (servidor) |
| Plazo vencido | `dispute-escrow` → `resolve-dispute` | Verificador y resolver (servidor) |

Roles del contrato: la **fundación** es quien recibe; el **verificador** aprueba el hito y libera; el **resolver** es el único que puede devolver el aporte. El aliado solo deposita. Detalle completo en [`docs/trustless-work.md`](docs/trustless-work.md).

## Compruébalo en la red de pruebas

Campaña `RAIZ-001`, «Brillo Compartido»: meta 200 USDC, contrapartida 200 USDC, plazo 13 de diciembre de 2026, 11:59 p. m. (hora de Colombia).

| Qué pasó | Transacción |
| --- | --- |
| El aliado bloqueó **200 USDC** en el contrato de custodia. | [`5035df1a…`](https://stellar.expert/explorer/testnet/tx/5035df1a63bcdaa8d4e5102391caadda9f458bd38bfef75a0ce9bbb573a5750b) |
| La comunidad donó **41 USDC** en 3 donaciones con memo `RAIZ-001`. | [Cuenta de la fundación](https://stellar.expert/explorer/testnet/account/GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV) |
| El plazo venció sin cumplir la meta. 87 segundos después el contrato devolvió **199,4 USDC** al aliado (200 menos 0,3 % de comisión). | [`7a0350a7…`](https://stellar.expert/explorer/testnet/tx/7a0350a7a2c63a3db4481b583fd9e5b11d8e7b683addcfe8ec6cd4374e39ea8e) |
| El otro camino, con un contrato de prueba: meta cumplida y entrega de **0,997 USDC** a la fundación (1 menos 0,3 %). | [`559c3c1e…`](https://stellar.expert/explorer/testnet/tx/559c3c1ef7a94b7ba8ca739969ce304e8fece9bbfd6eedaf6b9432f2a93a0637) |

- Contrato de custodia: [`CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7`](https://stellar.expert/explorer/testnet/contract/CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7)
- Cuenta de la fundación: `GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV`
- Total recibido por la fundación al 14 de diciembre de 2026: **80,991 USDC** en 11 ingresos de 3 billeteras.

La lista completa de cuentas y transacciones está en [`docs/evidencia-testnet.md`](docs/evidencia-testnet.md).

## Cómo probarlo

**Sin instalar nada**

1. Abre https://rai-zx-baf.vercel.app y recorre el inicio.
2. Entra a **Transparencia**: cada ingreso tiene un enlace a su transacción en el explorador.
3. Entra a **Campañas** y abre «Brillo Compartido»: verás su línea de tiempo y el enlace al contrato de custodia.

**Donando en la red de pruebas**

1. Instala [Freighter](https://www.freighter.app) y cambia la red a *Testnet*.
2. Sigue la página **Cómo donar** del sitio para activar la cuenta y tener USDC de prueba.
3. Oprime **Donar**, conecta la billetera, elige el monto y firma.
4. Abre **Ver el comprobante** y luego **Transparencia**: la donación aparece en segundos.

El panel de la fundación exige firmar con la billetera de la organización, así que no se puede abrir desde fuera. En el [video](https://youtu.be/ZFJyf6qUN-8) se ve funcionando.

## Viabilidad

| Aspecto | Situación |
| --- | --- |
| **Costo de donar** | La comisión base de Stellar: menos de un centavo, sin importar el monto. |
| **Costo de la contrapartida** | 0,3 % de Trustless Work sobre el aporte, al entregarlo o devolverlo. |
| **Comisión de la plataforma** | Ninguna. |
| **Costo de operar** | Un despliegue en Vercel y un almacén pequeño (Upstash Redis). No hay base de datos de transacciones: las guarda la red. |
| **Barrera de entrada para quien dona** | No crea cuenta ni entrega datos. Necesita una billetera con USDC; la página *Cómo donar* lo explica. |
| **Barrera de entrada para la fundación** | Una billetera. No hay usuarios ni contraseñas que administrar. |
| **Contabilidad** | Ingresos filtrables por mes y destino, y descarga para Excel. |

Qué falta para usarlo con dinero real:

- Pasar a la red principal de Stellar: cambiar la red, el emisor de USDC y la dirección de la API de Trustless Work, que hoy son constantes de pruebas.
- Que el resolver de la custodia sea un tercero distinto de quien opera la plataforma.
- Una entrada y salida a pesos, para quien no tiene USDC y para que la fundación pueda gastar lo recibido.
- Admitir más de una fundación.

## Correrlo en tu computador

Necesitas Node 20 o superior y pnpm.

```bash
pnpm install
pnpm testnet:setup   # crea las billeteras de prueba, les pone USDC y escribe .env.local
pnpm dev
```

`pnpm testnet:setup` deja en `.env.local` las llaves de las billeteras de prueba. Falta agregar a mano `TRUSTLESS_API_KEY`, que se obtiene en el panel de Trustless Work. Ese archivo no se versiona.

Para entrar al panel con Freighter, importa en la extensión la llave `FOUNDATION_SECRET` de `.env.local` y cambia la red a *Testnet*.

## Publicarlo en Vercel

El repositorio se publica tal cual, pero el sitio necesita esta configuración en **Settings → Environment Variables** del proyecto:

| Variable | Para qué |
| --- | --- |
| `VERIFIER_SECRET` | Llave con la que el servidor abre sesiones y pide al contrato entregar o devolver un aporte. |
| `RESOLVER_SECRET` | Llave que resuelve la devolución cuando un plazo vence. |
| `TRUSTLESS_API_KEY` | Acceso a Trustless Work para crear y mover los contratos. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Almacén donde se guardan campañas y necesidades. Las crea sola la integración **Upstash for Redis** al conectarla al proyecto desde la pestaña *Storage*. |

Las tres primeras deben ser las mismas de `.env.local`. Después de guardarlas hay que volver a desplegar.

Sin el almacén el sitio muestra los datos de arranque de [`src/content/seed.ts`](src/content/seed.ts) y recibe donaciones, pero no puede guardar cambios (crear necesidades o campañas, registrar un aporte bloqueado). Con el almacén conectado, `pnpm store:push` lleva a él las campañas y necesidades del archivo local.

## Pruebas y comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm test` | 196 pruebas de las reglas: campañas, donaciones, ingresos, sesiones y almacén. |
| `pnpm typecheck` y `pnpm lint` | Revisión de tipos y de estilo. |
| `pnpm build` | Compila la versión de producción. |
| `pnpm campaign:donate <monto> [1\|2] [destino] [--sitio]` | Dona desde una billetera de prueba. |
| `pnpm campaign:verify` | Verifica la meta y entrega o devuelve el aporte. |
| `pnpm escrow:smoke` | Recorre el contrato completo con 1 USDC: crear, bloquear, verificar y entregar. |
| `pnpm campaign:smoke` | Recorre en la red de pruebas una campaña completa: crear, bloquear, donar y entregar. |
| `pnpm panel:smoke` y `pnpm needs:smoke` | Prueban el panel y las necesidades contra el servidor local. |

Qué cubre cada prueba y todas las variables de entorno: [`docs/pruebas-y-comandos.md`](docs/pruebas-y-comandos.md).

## Documentación técnica

| Documento | Contenido |
| --- | --- |
| [`docs/arquitectura.md`](docs/arquitectura.md) | Componentes, qué se guarda y dónde, estados de una campaña, páginas y carpetas. |
| [`docs/trustless-work.md`](docs/trustless-work.md) | Custodia del aporte: roles, llamadas a la API, ciclo de vida, aplicación automática de la regla y comisión. |
| [`docs/stellar.md`](docs/stellar.md) | Cómo se dona, el memo, cómo se cuenta la meta y de dónde salen las cifras. |
| [`docs/api.md`](docs/api.md) | Rutas del servidor: qué reciben y qué devuelven. |
| [`docs/seguridad-y-privacidad.md`](docs/seguridad-y-privacidad.md) | Inicio de sesión con billetera, validaciones, llaves y datos que no se guardan. |
| [`docs/evidencia-testnet.md`](docs/evidencia-testnet.md) | Cuentas, contrato y transacciones para comprobarlo en la red. |
| [`docs/pruebas-y-comandos.md`](docs/pruebas-y-comandos.md) | Pruebas, comandos y variables de entorno. |

## Con qué está hecho

| Capa | Tecnología |
| --- | --- |
| Aplicación | Next.js 16, React 19, TypeScript |
| Interfaz | Tailwind CSS 4, Motion |
| Stellar | `@stellar/stellar-sdk` 17 y Horizon |
| Billeteras | Stellar Wallets Kit (Freighter, xBull, LOBSTR, Albedo) |
| Custodia | API de Trustless Work, contrato *single-release* |
| Almacén | Upstash Redis |
| Despliegue | Vercel, con una tarea programada diaria |
| Pruebas | Ejecutor de pruebas de Node con `tsx` |

## Límites del piloto

- Corre solo en la red de pruebas de Stellar: no hay dinero real.
- El contrato no lee las donaciones por sí mismo: la meta la comprueba el servidor leyendo la red, y deja la evidencia escrita en el contrato.
- Las llaves que aprueban y resuelven la custodia las tiene el servidor.
- Atiende a una sola fundación.
- Quien dona necesita USDC en su billetera: todavía no hay pago en pesos.

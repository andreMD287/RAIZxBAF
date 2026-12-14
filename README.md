# Semillas de Amor: dona y mira a dónde llega

Plataforma de donaciones para la Fundación Semillas de Amor (La Calera, Cundinamarca), construida sobre Stellar para la hackathon **Raíz: Construye para donar**, en el reto *Donación que se libera por metas*.

Sitio publicado: https://rai-zx-baf.vercel.app

Video de la presentación y el demo: https://youtu.be/ZFJyf6qUN-8

El sitio está en **versión piloto**: corre en la red de pruebas de Stellar y usa USDC de prueba, no dinero real. El sitio no guarda ni escribe en la red datos de niños, familias ni donantes; de quien dona solo se ve la dirección pública de su billetera.

## Qué hace

**Para quien dona**

- Dona USDC con su billetera de Stellar (Freighter, xBull, LOBSTR o Albedo), sin crear cuenta. Antes de enviar ve su saldo y el equivalente aproximado en pesos, y al terminar recibe su comprobante.
- Si nunca ha usado una billetera, la página **Cómo donar** lo lleva paso a paso.
- Conoce a la fundación con sus datos reales (NIT, dirección, contacto y cifras), tomados de su [sitio oficial](https://semillasdeamor.com.co), y ve en pesos en qué se convierte su donación.
- Elige para qué: "donde más se necesite" o una campaña con contrapartida.
- Ve en **Transparencia** todo lo que ha recibido la fundación y en **Mis donaciones** lo que ha dado, cada ingreso con su comprobante en un explorador público.

**Para la fundación**

- Entra al panel confirmando con la billetera de la organización. No hay usuario ni contraseña, y la pantalla de entrada no revela cuál es esa billetera.
- Ve un resumen con el saldo, lo recibido en el mes, los pendientes y los ingresos por día.
- Lleva la lista de lo que paga todo el año (arriendo, comida). Es interna: quien dona no la ve.
- Crea campañas con contrapartida, con un paso de confirmación antes de cada acción que no se puede deshacer.
- Filtra sus ingresos por mes y por destino, y los descarga para la contabilidad.

## Campañas con contrapartida

Alguien se compromete a donar un monto si la comunidad junta otro antes de una fecha.

1. La fundación crea la campaña en el panel: meta, aporte y plazo. El servidor abre un contrato de custodia de [Trustless Work](https://www.trustlesswork.com) en Stellar.
2. Quien pone el aporte lo bloquea en ese contrato con su propia billetera, desde un enlace que le envía la fundación. La fundación nunca toca ese dinero.
3. La comunidad dona directo a la cuenta de la fundación. Cada donación lleva en su memo el identificador de la campaña.
4. Si la meta se cumple a tiempo, el aporte se entrega a la fundación (menos 0,3 % de comisión de la custodia). Si el plazo vence sin cumplirla, el aporte vuelve completo a quien lo puso.

La meta, el aporte y el plazo no se pueden cambiar después de crear la campaña: son la regla con la que la gente decide donar.

La regla se aplica sola. Cada vez que alguien abre el sitio, y una vez al día aunque nadie lo abra (tarea programada en `vercel.json`), el servidor revisa las campañas: si una ya cumplió la meta entrega su aporte, y si venció lo devuelve. Nadie del equipo tiene que acordarse de hacerlo; el panel conserva un botón para pedirlo a mano si algo falla.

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
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Base de datos donde se guardan campañas y necesidades. Las crea sola la integración **Upstash for Redis** al conectarla al proyecto desde la pestaña *Storage*. |

Las tres primeras deben ser las mismas de `.env.local`. Después de guardarlas hay que volver a desplegar.

Sin la base de datos el sitio muestra los datos de arranque de `src/content/seed.ts` y recibe donaciones, pero no puede guardar cambios (crear necesidades o campañas, registrar un aporte bloqueado). Con la base conectada, `pnpm store:push` lleva a ella las campañas y necesidades del archivo local.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm test` | Pruebas de las reglas: campañas, necesidades, ingresos, sesiones y almacenamiento. |
| `pnpm typecheck` y `pnpm lint` | Revisión de tipos y de estilo. |
| `pnpm campaign:donate <monto> [1\|2] [destino] [--sitio]` | Dona desde una billetera de prueba. |
| `pnpm campaign:verify` | Verifica la meta y entrega o devuelve el aporte. |
| `pnpm campaign:smoke` | Recorre en la red de pruebas una campaña completa: crear, bloquear, donar y entregar. |
| `pnpm panel:smoke` y `pnpm needs:smoke` | Prueban el panel y las necesidades contra el servidor local. |

## Con qué está hecho

Next.js 16, React 19 y TypeScript; Tailwind CSS 4; Stellar SDK y Horizon para leer y enviar pagos; Stellar Wallets Kit para las billeteras; Trustless Work para el contrato de custodia.

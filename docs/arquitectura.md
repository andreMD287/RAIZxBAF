# Arquitectura

## En una frase

Una aplicación Next.js con dos caras (el sitio para quien dona y el panel de la fundación) que **no guarda dinero ni montos**: arma transacciones para que cada persona las firme con su billetera, lee las cifras directamente de Stellar y delega la custodia del aporte de contrapartida a un contrato de Trustless Work.

## Componentes

```mermaid
flowchart LR
    subgraph Navegador
        Sitio[Sitio público]
        Panel[Panel de la fundación]
        Billetera[Billetera de la persona]
    end

    subgraph Servidor["Servidor (Next.js en Vercel)"]
        API[Rutas /api]
        Reglas[Reglas en src/lib]
    end

    Horizon[(Stellar testnet<br/>Horizon)]
    TW[API de Trustless Work]
    Contrato[(Contrato de custodia<br/>Soroban)]
    Redis[(Upstash Redis)]
    TRM[datos.gov.co<br/>TRM]

    Sitio --> API
    Panel --> API
    Sitio <--> Billetera
    Panel <--> Billetera
    API --> Reglas
    Reglas -->|lee pagos, envía donaciones| Horizon
    Reglas -->|crea y mueve la custodia| TW
    TW --> Contrato
    Contrato --- Horizon
    Reglas -->|textos y estado de campañas| Redis
    Reglas -->|tasa del dólar| TRM
```

| Componente | Tecnología | Responsabilidad |
| --- | --- | --- |
| Sitio público | Next.js 16 (App Router), React 19, Tailwind CSS 4 | Conocer a la fundación, donar, ver campañas, Transparencia y Mis donaciones. |
| Panel de la fundación | El mismo proyecto, rutas `/fundacion` | Resumen, ingresos, necesidades internas y campañas. Exige sesión. |
| Rutas `/api` | Route Handlers de Next.js | Arman transacciones, validan lo firmado, leen la red y aplican las reglas. |
| Reglas | TypeScript puro en `src/lib` | Toda la lógica, separada de la pantalla y cubierta con 196 pruebas. |
| Billeteras | Stellar Wallets Kit | Conectar Freighter, xBull, LOBSTR o Albedo y firmar. |
| Stellar | `@stellar/stellar-sdk` y Horizon | Pagos en USDC y lectura de todos los ingresos. |
| Custodia | API de Trustless Work (contrato *single-release*) | Retener, entregar o devolver el aporte de contrapartida. |
| Almacén | Upstash Redis por HTTP | Textos y estado de las campañas, y la lista interna de necesidades. |

## Qué se guarda y dónde

| Dato | Dónde vive | Quién lo puede cambiar |
| --- | --- | --- |
| Donaciones: monto, fecha, de quién, para qué (memo) | En la red de Stellar | Nadie. Son transacciones confirmadas. |
| Aporte de contrapartida | En el contrato de custodia | Solo el contrato, según sus roles. |
| Campañas: nombre, descripción, meta, aporte, plazo, cuentas, contrato y eventos con enlace a su transacción | Almacén (un documento JSON bajo la clave `raiz:almacen`) | La fundación edita solo los textos. Meta, aporte y plazo son fijos. |
| Necesidades internas de la fundación | El mismo almacén | La fundación, desde el panel. |
| Sesión de la fundación | Cookie firmada en su navegador | Vence sola a las 8 horas. |
| Llaves del servidor | Variables de entorno | Quien administra el despliegue. |
| Datos de niños, familias o donantes | **En ninguna parte** | No se recogen. |

El almacén tiene tres orígenes, elegidos en [`src/lib/campaign/storage.ts`](../src/lib/campaign/storage.ts):

1. **Redis** (sitio publicado), si el entorno trae sus credenciales.
2. **Archivo local** `campaign.config.json` (desarrollo), que git ignora.
3. **Datos de arranque** de [`src/content/seed.ts`](../src/content/seed.ts), de solo lectura, mientras no se haya guardado nada.

Si el almacén no admite escrituras, el servidor no crea contratos ni mueve aportes: primero comprueba que podrá anotar el resultado.

## Estados de una campaña

El estado no se guarda: se calcula en cada consulta con lo donado en la red, el plazo y los eventos del contrato ([`src/lib/campaign/status.ts`](../src/lib/campaign/status.ts)).

```mermaid
stateDiagram-v2
    [*] --> Creada: la fundación crea la campaña y se despliega el contrato
    Creada --> open: el aliado bloquea el aporte
    open --> goal_met: lo donado alcanza la meta antes del plazo
    open --> expired: vence el plazo sin cumplir la meta
    goal_met --> released: el contrato entrega el aporte a la fundación
    expired --> refunded: el contrato devuelve el aporte al aliado
    released --> [*]
    refunded --> [*]
```

| Estado | Significado | ¿Recibe donaciones para la meta? |
| --- | --- | --- |
| `open` sin aporte bloqueado | Creada, falta que el aliado deposite | No |
| `open` con aporte bloqueado | En curso | Sí |
| `goal_met` | Meta cumplida, entrega en proceso | No |
| `released` | La fundación recibió el aporte | No |
| `expired` | Plazo vencido, devolución en proceso | No |
| `refunded` | El aliado recuperó su aporte | No |

Los pasos `goal_met → released` y `expired → refunded` los hace el servidor solo. El detalle está en [trustless-work.md](trustless-work.md).

## Páginas

| Ruta | Para quién | Qué muestra |
| --- | --- | --- |
| `/` | Quien dona | La fundación, la campaña destacada, en qué se convierte la donación y cómo donar. |
| `/campana` y `/campana/{id}` | Quien dona | Lista de campañas y el detalle de cada una: para qué es, avance, aporte en custodia, línea de tiempo y donaciones. |
| `/como-donar` | Quien nunca ha usado una billetera | El paso a paso. |
| `/transparencia` | Cualquiera | Todo lo recibido por la fundación, ingreso por ingreso, con su comprobante. |
| `/mis-donaciones` | Quien dona | Lo que ha dado la billetera conectada. |
| `/aporte/{id}` | El aliado de una campaña | El paso para bloquear su aporte en la custodia. |
| `/fundacion` | La fundación | Resumen: saldo, recibido en el mes, pendientes, ingresos por día. |
| `/fundacion/ingresos` | La fundación | Ingresos con filtros por mes y destino, y descarga para Excel. |
| `/fundacion/necesidades` | La fundación | Lista interna de lo que paga todo el año. |
| `/fundacion/campanas` | La fundación | Crear campañas, editar sus textos y ver su estado. |

## Carpetas

```text
src/
  app/
    (sitio)/         Páginas públicas
    fundacion/       Panel de la fundación
    api/             Rutas del servidor (ver api.md)
  components/        Interfaz: diálogo de donar, medidor de la campaña, panel
  content/           Datos de la fundación y datos de arranque
  lib/
    stellar/         Red, armado y validación de donaciones, lectura de pagos
    trustless/       Cliente de la API de Trustless Work y acciones del contrato
    verifier/        Comprobación de la meta y aplicación automática de la regla
    match/           Bloqueo del aporte por parte del aliado
    campaign/        Modelo, estados, creación, edición y almacén de campañas
    donations/       Destinos de una donación
    income/          Vista de ingresos, versión pública y exportación CSV
    needs/           Necesidades internas de la fundación
    auth/            Inicio de sesión con billetera y sesión
    panel/           Datos del resumen del panel
    rates/           Tasa del dólar en pesos
    wallet/          Conexión con las billeteras
scripts/             Preparación de la red de pruebas y pruebas de punta a punta
docs/                Esta documentación
```

## Decisiones de diseño

| Decisión | Razón |
| --- | --- |
| La red es la única fuente de las cifras | Lo que se publica no depende de la buena fe de nadie y cualquiera lo puede repetir. |
| Las donaciones de la comunidad van directo a la fundación | Llegan completas y de inmediato, y no dependen del resultado de la campaña. |
| Solo el aporte de contrapartida va al contrato | Es el único dinero condicionado a una meta. |
| El servidor arma las transacciones y la billetera las firma | La persona no instala nada más ni entrega llaves, y el servidor valida exactamente lo que reenvía. |
| Meta, aporte y plazo no se editan | Son la promesa con la que la gente decide donar. |
| La regla se aplica sin intervención humana | La entrega o la devolución no dependen de que alguien se acuerde. |
| Las necesidades internas no se publican | En qué gasta la fundación cada peso es asunto suyo. Quien dona elige «Donde más se necesite» o una campaña. |
| Mensajes de error en lenguaje de la persona | Los códigos técnicos quedan en el registro del servidor. |

## Límites actuales

- Corre solo en la red de pruebas de Stellar, con USDC de prueba.
- Atiende a una sola fundación: la cuenta que recibe sale de la campaña guardada.
- El almacén es un único documento que se lee y se reescribe completo. Alcanza para una fundación con pocas campañas, no para muchas escrituras simultáneas.
- Los candados contra operaciones repetidas (crear campaña, bloquear aporte, aplicar la regla) viven en la memoria de cada instancia del servidor, respaldados por la marca `settleAttemptAt` en el almacén y por la confirmación de la red.
- No hay entrada ni salida a pesos: quien dona necesita USDC en su billetera, y la fundación recibe USDC.

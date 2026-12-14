# Rutas del servidor

Todas viven en [`src/app/api`](../src/app/api) y responden JSON, salvo la descarga de ingresos. Los errores llevan siempre un campo `error` con un texto para la persona; el detalle técnico queda en el registro del servidor.

## Públicas (lectura)

| Método y ruta | Qué devuelve |
| --- | --- |
| `GET /api/campanas` | Todas las campañas con su avance leído de la red. Además, si alguna ya cumplió la meta o venció, después de responder aplica su regla (entrega o devolución). |
| `GET /api/campaign?id=RAIZ-001` | Una campaña. Sin `id`, la que el sitio destaca. |
| `GET /api/ingresos` | Todo el USDC recibido por la fundación: saldo, resumen por tipo y cada ingreso con su transacción. Versión pública: no nombra las necesidades internas. |
| `GET /api/fondo` | Cuánto se ha recibido para «Donde más se necesite». |
| `GET /api/billetera?address=G…` | Si una billetera existe en la red, si tiene USDC activado y cuánto tiene. |
| `GET /api/tasa` | Tasa oficial del dólar en pesos (TRM), para mostrar equivalentes. |

Forma de una campaña (`Campaign` en [`src/lib/campaign/types.ts`](../src/lib/campaign/types.ts)):

```json
{
  "id": "RAIZ-001",
  "title": "Brillo Compartido",
  "program": "Útiles, cuadernos y materiales de arte…",
  "asset": "USDC",
  "goalAmount": 200,
  "raisedAmount": 41,
  "matchAmount": 200,
  "deadline": "2026-12-13T23:59:00-05:00",
  "status": "refunded",
  "matchLocked": true,
  "escrowUrl": "https://stellar.expert/explorer/testnet/contract/CBTZ…",
  "donations": [{ "donor": "GCPX…2ZS6", "amount": 1, "at": "…", "txUrl": "…" }],
  "events": [{ "kind": "match_locked", "at": "…", "txUrl": "…" }]
}
```

## Donar

| Método y ruta | Cuerpo | Respuesta |
| --- | --- | --- |
| `POST /api/donations/prepare` | `{ donor, amount, destination }` | `{ xdr, networkPassphrase, destination }`: la transacción sin firmar. |
| `POST /api/donations/submit` | `{ signedXdr, destination? }` | `{ hash, txUrl, amount, destination }`: el comprobante. |

`destination` es `GENERAL` o el identificador de una campaña. Si no llega al enviar, se toma del memo de la transacción firmada. Las validaciones están en [stellar.md](stellar.md).

## Bloquear el aporte de contrapartida

| Método y ruta | Cuerpo | Respuesta |
| --- | --- | --- |
| `POST /api/aporte/preparar` | `{ id, donor }` | `{ xdr, ticket }`: la transacción de depósito en la custodia y su comprobante sellado. |
| `POST /api/aporte/enviar` | `{ id, signedXdr, ticket }` | `{ txUrl, campaign }`, solo cuando la red confirma el depósito. |

Detalle en [trustless-work.md](trustless-work.md).

## Panel de la fundación (exigen sesión)

Sin sesión responden `401` con `code: "not_signed_in"`.

| Método y ruta | Qué hace |
| --- | --- |
| `POST /api/fundacion/reto` | Paso 1 de entrar: entrega el reto para firmar. Solo la billetera de la fundación lo recibe. |
| `POST /api/fundacion/sesion` | Paso 2: comprueba la firma del reto y abre la sesión. |
| `GET /api/fundacion/sesion` | Dice si hay sesión abierta en este navegador. No exige sesión. |
| `DELETE /api/fundacion/sesion` | Cierra la sesión. |
| `GET /api/fundacion/panel` | Datos del panel: ingresos, necesidades, campañas y qué acción corresponde a cada una. |
| `GET /api/fundacion/ingresos` | Descarga los ingresos en CSV para Excel o contabilidad. |
| `POST /api/fundacion/campanas` | Crea una campaña y despliega su contrato de custodia. |
| `PATCH /api/fundacion/campana` | Cambia los textos de una campaña. Meta, aporte y plazo no se editan. |
| `POST /api/fundacion/necesidades` | Crea una necesidad interna. |
| `PATCH /api/fundacion/necesidades` | Edita o pone en pausa una necesidad. |
| `POST /api/fundacion/verificar` | Pide verificar la meta de una campaña. Solo mueve el aporte si la regla lo permite. |

## Códigos de respuesta

| Código | Cuándo |
| --- | --- |
| `200`, `201` | La operación se hizo. |
| `400` | Faltan datos, el monto o la billetera no sirven, o la red rechazó la transacción. Trae un `code` y un texto para la persona. |
| `401`, `403` | No hay sesión, o la billetera no es la de la fundación. |
| `404` | La campaña o la necesidad no existe. |
| `409` | Ya hay una campaña creándose. |
| `502`, `503` | Un servicio externo no respondió, o al servidor le falta configuración. |
| `500` | Fallo inesperado. Si el dinero ya había salido hacia la red, el mensaje pide revisar antes de repetir. |

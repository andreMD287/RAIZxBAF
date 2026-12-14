# Pagos y lectura de datos en Stellar

Este documento explica cómo se dona, cómo se sabe a qué va cada donación y de dónde salen las cifras que muestra el sitio.

## Red y moneda

| Dato | Valor | Dónde está en el código |
| --- | --- | --- |
| Red | Stellar **testnet** (red de pruebas) | [`src/lib/stellar/network.ts`](../src/lib/stellar/network.ts) |
| Horizon | `https://horizon-testnet.stellar.org` | `HORIZON_URL` |
| Moneda | USDC de prueba | `USDC` |
| Emisor de USDC | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | `USDC_ISSUER` |
| Explorador | `https://stellar.expert/explorer/testnet` | `explorerTxUrl`, `explorerContractUrl` |
| Billeteras | Freighter, xBull, LOBSTR y Albedo, con Stellar Wallets Kit | [`src/lib/wallet/kit.ts`](../src/lib/wallet/kit.ts) |

No hay dinero real. Los montos se manejan en *stroops* (enteros de 7 decimales, con `bigint`) para no perder precisión.

## Cómo se dona

Una donación es **un pago de USDC desde la billetera de la persona a la cuenta de la fundación**. El servidor arma la transacción, la billetera la firma y el servidor la envía. Las llaves nunca salen de la billetera.

```mermaid
sequenceDiagram
    participant P as Persona (navegador)
    participant W as Su billetera
    participant S as Servidor
    participant H as Horizon (Stellar)

    P->>S: POST /api/donations/prepare {donor, amount, destination}
    S->>H: Lee la cuenta: ¿existe?, ¿tiene USDC?, ¿le alcanza?
    S-->>P: Transacción sin firmar (XDR)
    P->>W: Pide la firma
    W-->>P: Transacción firmada
    P->>S: POST /api/donations/submit {signedXdr}
    S->>S: Valida que sea exactamente una donación a la fundación
    S->>H: Envía la transacción
    H-->>S: Hash
    S-->>P: Comprobante (enlace al explorador)
```

### Paso 1: preparar (`POST /api/donations/prepare`)

Función `buildDonationTx` en [`src/lib/stellar/donation-tx.ts`](../src/lib/stellar/donation-tx.ts). La transacción tiene:

- una sola operación `payment` en USDC hacia la cuenta de la fundación;
- un **memo de texto** con el destino (ver [El memo dice para qué es](#el-memo-dice-para-qué-es));
- la comisión base de la red (`BASE_FEE`, 100 *stroops* de XLM, menos de un centavo);
- cinco minutos para firmarla.

Antes de armarla, el servidor revisa en Horizon el estado de la billetera y responde con un mensaje que la persona entiende:

| Código | Situación |
| --- | --- |
| `invalid_address` | La dirección no es una cuenta válida. |
| `invalid_amount` | El monto no es un número mayor que cero. |
| `account_not_found` | La billetera todavía no existe en la red. |
| `no_trustline` | La billetera no tiene USDC activado. |
| `insufficient_balance` | El saldo de USDC no alcanza. |
| `donor_not_allowed` | La billetera es la de la fundación, o la del aliado donando a su propia campaña. |
| `unknown_destination` | El destino pedido no existe. |
| `destination_closed` | La campaña ya cerró o su aporte todavía no está bloqueado. |

El diálogo de donar consulta además `GET /api/billetera?address=…` para mostrar el saldo antes de enviar nada.

### Paso 2: enviar (`POST /api/donations/submit`)

El servidor no reenvía cualquier cosa. `validateSignedDonation` exige que la transacción firmada:

- esté firmada y no sea de tipo *fee bump*;
- tenga exactamente **una** operación y que sea un `payment`;
- pague a la cuenta de la fundación;
- sea en USDC del emisor correcto;
- lleve el memo del destino;
- venga de una billetera permitida.

Si la red la rechaza, los códigos técnicos (`op_underfunded`, `tx_bad_seq`, …) se traducen a un mensaje claro y el detalle queda solo en el registro del servidor. Si el fallo llega después de enviar, el sitio no afirma que «no pasó nada»: pide revisar la billetera antes de repetir, para no donar dos veces.

## El memo dice para qué es

El sitio no guarda en ninguna base de datos a qué va cada donación. Va escrito en el memo de la propia transacción.

| Memo | Destino |
| --- | --- |
| `GENERAL` | «Donde más se necesite»: la fundación decide en qué usarla. |
| `RAIZ-001`, `RAIZ-002`, … | Una campaña con contrapartida. Cuenta para su meta. |
| Identificador de una necesidad (por ejemplo `ARRIENDO-LUGAR`) | Uso interno de la fundación. Quien dona no ve estas opciones. |

Quien dona elige entre dos opciones: «Donde más se necesite» o una campaña abierta.

## Cómo se cuenta la meta de una campaña

`selectDonations` en [`src/lib/stellar/donations.ts`](../src/lib/stellar/donations.ts) lee **todos** los pagos de la cuenta de la fundación (`GET /accounts/{cuenta}/payments?join=transactions`, paginado) y cuenta para la meta solo los que cumplen todo esto:

1. La transacción fue exitosa.
2. Es un pago (`payment` o `path_payment`) recibido por la fundación.
3. Es USDC del emisor correcto.
4. El memo de texto es el identificador de la campaña.
5. Se hizo entre el inicio de la campaña y su plazo.
6. No lo envió la fundación ni el aliado que puso la contrapartida.

La regla 6 evita que la meta se cumpla con dinero de quien ya está en la campaña. La regla 5 hace que una donación tardía no cuente, y que una meta cumplida a tiempo no se pierda.

## De dónde salen las cifras del sitio

El sitio **no guarda montos**. Transparencia, Mis donaciones, la barra de la campaña y el panel de la fundación se calculan en cada consulta leyendo la cuenta de la fundación en Horizon.

`selectIncome` en [`src/lib/stellar/income.ts`](../src/lib/stellar/income.ts) clasifica cada ingreso de USDC:

| Tipo | Cómo se reconoce | Se muestra como |
| --- | --- | --- |
| `campaign` | Pago de una persona con memo de una campaña | «A campañas» |
| `general` | Pago de una persona sin memo de campaña ni de necesidad | «Donde más se necesite» |
| `need` | Pago de una persona con memo de una necesidad | En el panel, con su nombre. En público, como «Donde más se necesite» |
| `match` | Transferencia hecha por el contrato de custodia de una campaña | «Contrapartida» |
| `other` | Transferencia desde un contrato que no es de ninguna campaña guardada | «Otros» |

Cada ingreso se publica con su monto, su fecha, la dirección abreviada de quien lo envió y el enlace a la transacción en el explorador.

Consecuencia: las cifras no las escribe nadie y no se pueden maquillar. Cualquiera puede repetir la consulta y obtener lo mismo.

### Actualización en vivo

| Pantalla | Cada cuánto vuelve a leer |
| --- | --- |
| Inicio y campañas | 8 segundos |
| Transparencia y Mis donaciones | 15 segundos, y de inmediato después de donar |
| Panel de la fundación | 15 segundos |

## Equivalente en pesos

Junto a cada monto en USDC el sitio muestra un equivalente aproximado en pesos colombianos. La tasa es la **TRM oficial** publicada en [datos.gov.co](https://www.datos.gov.co/resource/32sa-8pi3.json), se guarda en memoria seis horas y solo sirve de referencia: no interviene en ningún pago. Si la fuente no responde, el sitio sigue funcionando y deja de mostrar pesos. Código: [`src/lib/rates/cop.ts`](../src/lib/rates/cop.ts).

## Por qué Stellar

- **Costo:** enviar una donación cuesta la comisión base de la red, menos de un centavo, sin importar el monto.
- **Velocidad:** la donación queda confirmada en segundos y el comprobante es la transacción misma.
- **Dólar digital:** USDC evita que la donación pierda valor entre que se da y que se usa.
- **Sin cuentas ni contraseñas:** la billetera es la identidad, tanto de quien dona como de la fundación.
- **Contratos:** la custodia de Trustless Work corre sobre Soroban, en la misma red.

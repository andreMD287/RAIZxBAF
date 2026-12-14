# Evidencia en la red de pruebas

Todo lo que sigue se puede comprobar sin instalar nada, abriendo los enlaces en un explorador público de Stellar. Datos tomados de la red el 14 de diciembre de 2026.

## Cuentas y contrato

| Qué es | Dirección |
| --- | --- |
| Cuenta de la fundación (recibe las donaciones) | [`GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV`](https://stellar.expert/explorer/testnet/account/GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV) |
| Contrato de custodia de la campaña `RAIZ-001` | [`CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7`](https://stellar.expert/explorer/testnet/contract/CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7) |
| Aliado que puso la contrapartida | [`GANS3F2FKIBBGVEQ2IPW3YDLQGJ5P4WARU44TKZZXJGE4PAWGPIWXR5C`](https://stellar.expert/explorer/testnet/account/GANS3F2FKIBBGVEQ2IPW3YDLQGJ5P4WARU44TKZZXJGE4PAWGPIWXR5C) |
| Verificador (llave del servidor) | [`GBFAPE5VPSD6X6ACBGT2ZGPMALGNPEPQDI4QSVULEIXK336BFZRQ56X6`](https://stellar.expert/explorer/testnet/account/GBFAPE5VPSD6X6ACBGT2ZGPMALGNPEPQDI4QSVULEIXK336BFZRQ56X6) |
| Resolver (segunda llave del servidor) | [`GC22RRPQ7IESY2SV7FTCHCLBUIZPJMV76WHTCBPT2AEWRMU7JQUHQCBC`](https://stellar.expert/explorer/testnet/account/GC22RRPQ7IESY2SV7FTCHCLBUIZPJMV76WHTCBPT2AEWRMU7JQUHQCBC) |
| Emisor del USDC de prueba | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |

## Campaña `RAIZ-001`, «Brillo Compartido»: de principio a fin

Regla de la campaña: meta de la comunidad 200 USDC, contrapartida 200 USDC, plazo 13 de diciembre de 2026 a las 11:59 p. m. (hora de Colombia).

| Momento (UTC) | Qué pasó | Transacción |
| --- | --- | --- |
| 12 dic, 16:34:52 | El aliado bloqueó **200 USDC** en el contrato de custodia, con su billetera. | [`5035df1a…`](https://stellar.expert/explorer/testnet/tx/5035df1a63bcdaa8d4e5102391caadda9f458bd38bfef75a0ce9bbb573a5750b) |
| 12 dic, 15:36:22 | Donación de 25 USDC con memo `RAIZ-001`. | [`383313d4…`](https://stellar.expert/explorer/testnet/tx/383313d46b41d1dca58ca40476982d0c70c44be4f97011fc08bf3b1bce77006b) |
| 12 dic, 16:03:12 | Donación de 15 USDC con memo `RAIZ-001`. | [`220eee2e…`](https://stellar.expert/explorer/testnet/tx/220eee2e9250188432374cdb0d6c95a412942bd90932a3baac101d4b1c26b94e) |
| 14 dic, 02:03:47 | Donación de 1 USDC con memo `RAIZ-001`. | [`d1141ad4…`](https://stellar.expert/explorer/testnet/tx/d1141ad4088116b5fef4021da47bd307822670cdaa05cd736bed208d8c617307) |
| 14 dic, 04:59:00 | **Vence el plazo.** La comunidad llevaba 41 de 200 USDC: meta no cumplida. | (no es una transacción) |
| 14 dic, 05:00:22 | El verificador abrió la disputa sobre el contrato. | [`810e0663…`](https://stellar.expert/explorer/testnet/tx/810e0663fc0843e197511faa356ff4dec71f70b3eee3c6cf0bdc00a84d836182) |
| 14 dic, 05:00:27 | El resolver la resolvió: el contrato devolvió **199,4 USDC** al aliado y pagó 0,6 USDC de comisión a Trustless Work. | [`7a0350a7…`](https://stellar.expert/explorer/testnet/tx/7a0350a7a2c63a3db4481b583fd9e5b11d8e7b683addcfe8ec6cd4374e39ea8e) |

Lo que demuestra:

- **La regla se aplicó sin esperar a nadie.** La devolución quedó hecha 87 segundos después del vencimiento. El servidor revisa las campañas en cada visita al sitio y aplica la regla que corresponda.
- **La fundación nunca tuvo el aporte.** Salió del aliado al contrato y volvió del contrato al aliado.
- **Las donaciones de la comunidad se quedaron en la fundación.** Los 41 USDC llegaron directo a su cuenta y no dependían del resultado de la campaña.
- **El estado publicado coincide con la red.** `GET https://rai-zx-baf.vercel.app/api/campanas` devuelve `"status": "refunded"` con el enlace a la transacción de devolución.

## El otro camino: meta cumplida y entrega a la fundación

El camino de entrega se recorrió en la red de pruebas con contratos pequeños creados por las pruebas de punta a punta `pnpm escrow:smoke` (1 USDC) y `pnpm campaign:smoke` (2 USDC): crear, bloquear el aporte, cumplir la meta y liberar.

| Momento (UTC) | Qué pasó | Transacción |
| --- | --- | --- |
| 12 dic, 16:36:17 | Un contrato de prueba entregó su aporte de 1 USDC: **0,997 USDC** a la fundación y 0,003 USDC de comisión. | [`559c3c1e…`](https://stellar.expert/explorer/testnet/tx/559c3c1ef7a94b7ba8ca739969ce304e8fece9bbfd6eedaf6b9432f2a93a0637) |
| 12 dic, 18:02:17 | Otro contrato de prueba entregó su aporte de 2 USDC: **1,994 USDC** a la fundación. | [`26adcf8e…`](https://stellar.expert/explorer/testnet/tx/26adcf8e02d3e152a4278b352c5cbc7e0375f2eef3222030e86128c94ca7425c) |

En Transparencia estos dos ingresos aparecen como «Otros»: llegaron desde contratos de prueba que no pertenecen a ninguna campaña publicada.

## Donaciones generales

Pagos de USDC a la cuenta de la fundación con memo `GENERAL`:

| Momento (UTC) | Monto | Transacción |
| --- | --- | --- |
| 14 dic, 01:59:02 | 5 USDC | [`022b7c5c…`](https://stellar.expert/explorer/testnet/tx/022b7c5c6a507264f67f37fdbc6829cc8a9f5c7f1b3b74f5da7f9ef4367bb8f3) |
| 14 dic, 03:47:32 | 15 USDC | [`d4187293…`](https://stellar.expert/explorer/testnet/tx/d4187293ea39471dba2301ba88854f6699e41981edea72a198afaf7831650bf7) |
| 14 dic, 03:57:57 | 10 USDC | [`6e6f67df…`](https://stellar.expert/explorer/testnet/tx/6e6f67df7d8c78efc48310ba348455e2d61885fa90b99b797e0c026032d7023f) |

## Totales publicados

Lo que devuelve `GET /api/ingresos` en el sitio publicado, calculado al momento desde la red:

| Concepto | USDC |
| --- | --- |
| Total recibido por la fundación | 80,991 |
| A campañas | 41 |
| Donde más se necesite | 37 |
| Otros (entregas de contratos de prueba) | 2,991 |
| Ingresos | 11 |
| Billeteras distintas que han donado | 3 |

## Cómo repetir la comprobación

1. **En el sitio:** abre [Transparencia](https://rai-zx-baf.vercel.app/transparencia). Cada ingreso tiene su enlace al explorador.
2. **En la red, sin pasar por el sitio:** consulta los pagos de la cuenta de la fundación en Horizon:
   `https://horizon-testnet.stellar.org/accounts/GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV/payments?join=transactions&order=desc`
3. **El contrato:** abre el [contrato de custodia](https://stellar.expert/explorer/testnet/contract/CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7) y revisa su historial: un depósito de 200 USDC y una salida de 200 USDC.
4. **Donando:** con una billetera en la red de pruebas y USDC de prueba, haz una donación en el sitio. Aparece en Transparencia en segundos, con su comprobante.

# Documentación técnica

Plataforma de donaciones de la Fundación Semillas de Amor sobre Stellar. El resumen del proyecto está en el [README principal](../README.md); aquí está el detalle técnico.

| Documento | Responde a |
| --- | --- |
| [arquitectura.md](arquitectura.md) | ¿Qué componentes tiene, qué se guarda y dónde, y cuáles son los estados de una campaña? |
| [trustless-work.md](trustless-work.md) | ¿Cómo se usa Trustless Work para retener el aporte y entregarlo o devolverlo según la meta? |
| [stellar.md](stellar.md) | ¿Cómo se dona, cómo se sabe para qué es cada donación y de dónde salen las cifras? |
| [api.md](api.md) | ¿Qué rutas tiene el servidor y qué recibe y devuelve cada una? |
| [seguridad-y-privacidad.md](seguridad-y-privacidad.md) | ¿Cómo entra la fundación, qué valida el servidor, dónde están las llaves y qué datos no se guardan? |
| [evidencia-testnet.md](evidencia-testnet.md) | ¿Dónde se comprueba en la red que todo esto pasó? Cuentas, contrato y transacciones. |
| [pruebas-y-comandos.md](pruebas-y-comandos.md) | ¿Qué cubren las pruebas, cómo se corre y qué variables necesita? |

## Datos clave

| Dato | Valor |
| --- | --- |
| Sitio publicado | https://rai-zx-baf.vercel.app |
| Red | Stellar testnet (red de pruebas) |
| Moneda | USDC de prueba, emisor `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| Cuenta de la fundación | `GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV` |
| Contrato de custodia de `RAIZ-001` | `CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7` |
| Custodia | Trustless Work, contrato *single-release*, API `https://dev.api.trustlesswork.com` |
| Comisión de la custodia | 0,3 % del monto que sale del contrato |
| Comisión de la plataforma | 0 |

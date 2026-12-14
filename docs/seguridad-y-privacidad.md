# Seguridad y privacidad

## Principios

1. **El servidor nunca tiene las llaves de quien dona ni de la fundación.** Cada persona firma en su propia billetera.
2. **El servidor solo reenvía a la red lo que él mismo preparó**, y lo comprueba antes de enviarlo.
3. **No se guardan datos personales.** De quien dona solo existe la dirección pública de su billetera, que ya está en la red.
4. **Si algo falla con dinero en camino, no se afirma lo que no se sabe.** El sitio pide revisar antes de repetir.

## Inicio de sesión de la fundación

No hay usuario ni contraseña. Se entra firmando un reto con la billetera de la organización, según el estándar **SEP-10** de Stellar ([`src/lib/auth/challenge.ts`](../src/lib/auth/challenge.ts)).

```mermaid
sequenceDiagram
    participant F as Fundación (navegador)
    participant W as Billetera de la fundación
    participant S as Servidor

    F->>S: POST /api/fundacion/reto {address}
    S->>S: ¿Es la cuenta de la fundación?
    S-->>F: Reto firmado por el servidor (vence en 5 minutos)
    F->>W: Pide la firma del reto
    W-->>F: Reto firmado
    F->>S: POST /api/fundacion/sesion {xdr}
    S->>S: Comprueba emisor, vigencia y firma
    S-->>F: Cookie de sesión (8 horas)
```

- El reto es una transacción que **no se puede enviar a la red**: no mueve dinero.
- Solo la cuenta de la fundación recibe un reto. Cualquier otra billetera obtiene `403`.
- La pantalla de entrada no revela cuál es la billetera de la fundación.
- La sesión es un texto firmado con HMAC-SHA-256 que viaja en una cookie `httpOnly`, `sameSite=lax` y `secure` en producción ([`src/lib/auth/session.ts`](../src/lib/auth/session.ts)). Dura 8 horas y no requiere guardar nada en el servidor.
- En cada petición del panel se vuelve a comprobar que la billetera de la sesión sigue siendo la de la fundación.

## Validación de lo que se envía a la red

| Flujo | Qué comprueba el servidor antes de enviar |
| --- | --- |
| Donación | Una sola operación, de tipo pago, en USDC del emisor correcto, hacia la cuenta de la fundación, con el memo del destino y de una billetera permitida. Lo demás se rechaza sin enviarlo. |
| Bloqueo del aporte | Comprobante sellado (HMAC) que ata campaña, hash de la transacción y billetera: debe ser exactamente la transacción que el servidor preparó. |
| Entrega o devolución del aporte | La decide la regla de la campaña leída de la red, no quien hace la petición. Pedirla antes de tiempo no cambia nada. |

## Llaves y secretos

| Variable | Qué es | Dónde vive |
| --- | --- | --- |
| `VERIFIER_SECRET` | Llave con la que el servidor firma los retos de sesión, crea los contratos, y aprueba y libera el hito. | Variables de entorno |
| `RESOLVER_SECRET` | Llave que resuelve la devolución al aliado cuando vence un plazo. | Variables de entorno |
| `TRUSTLESS_API_KEY` | Acceso a la API de Trustless Work. | Variables de entorno |
| `SESSION_SECRET` (opcional) | Llave para sellar sesiones y comprobantes. Si falta, se deriva de `VERIFIER_SECRET`. | Variables de entorno |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Credenciales del almacén. | Las crea la integración de Upstash en Vercel |

- Ningún secreto está en el repositorio: `.env*` y `campaign.config.json` están en `.gitignore`.
- Los datos de arranque ([`src/content/seed.ts`](../src/content/seed.ts)) solo traen direcciones públicas, el contrato y enlaces a transacciones.
- La llave de la cuenta que **recibe** las donaciones no está en el servidor: la tiene la fundación en su billetera.

## Operaciones que no se repiten

| Riesgo | Cómo se evita |
| --- | --- |
| Donar dos veces por un error de red | Si el fallo llega después de enviar, el mensaje pide revisar la billetera antes de repetir. |
| Depositar dos veces el aporte | Un bloqueo a la vez por campaña, y el aporte solo se marca cuando Horizon confirma. |
| Entregar o devolver dos veces | Eventos únicos por campaña, mínimo 3 minutos entre intentos y una campaña en curso no se vuelve a tomar. |
| Crear dos campañas con el mismo identificador | Una creación a la vez. |
| Mover dinero sin poder anotarlo | Antes de crear un contrato o mover un aporte se comprueba que el almacén admite escrituras. |

## Privacidad

- El sitio **no guarda ni escribe en la red** datos de niños, niñas, familias ni donantes.
- De quien dona se muestra solo la dirección abreviada de su billetera (`GCPX…2ZS6`), que ya es pública en Stellar.
- No hay cuentas de usuario, correos ni formularios de datos personales.
- El sitio no usa fotos de niños ni de familias: las únicas imágenes son el logo de la fundación.
- Las necesidades internas de la fundación (por ejemplo arriendo o comida) no se publican: en Transparencia esas donaciones aparecen como «Donde más se necesite» ([`src/lib/income/public.ts`](../src/lib/income/public.ts)).
- Los datos de la fundación (NIT, dirección, contacto, cifras) son los de su [sitio oficial](https://semillasdeamor.com.co).

## Supuestos de confianza

Es un piloto, y conviene decir con claridad en quién se confía:

- **En la plataforma**, que tiene las llaves del verificador y del resolver. Con ellas se decide la entrega o la devolución del aporte. La regla está en el código y cada movimiento queda en la red con su transacción, pero para producción el resolver debería ser un tercero distinto de quien opera el sitio.
- **En Trustless Work**, por el contrato de custodia y su API.
- **En Horizon**, como fuente de lectura de la red.
- **En la fundación**, para el uso que da a lo recibido. La plataforma muestra lo que entra, no en qué se gasta.

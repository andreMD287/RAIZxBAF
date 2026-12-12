/**
 * Comisión que cobra Trustless Work cuando el contrato entrega el dinero: 0,3 %.
 * Se comprobó en la red de pruebas: de 1 USDC entregado llegaron 0,997 a la
 * fundación y 0,003 a la cuenta de Trustless Work.
 * Las donaciones de la comunidad no pasan por el contrato y llegan completas.
 */
export const ESCROW_FEE_RATE = 0.003;

/** Lo que llega a la fundación de un monto entregado por el contrato. */
export function netOfEscrowFee(amount: number): number {
  return Math.round(amount * (1 - ESCROW_FEE_RATE) * 100) / 100;
}

/** La comisión como se le muestra a una persona: "0,3 %". */
export const ESCROW_FEE_LABEL = `${(ESCROW_FEE_RATE * 100).toLocaleString("es-CO")} %`;

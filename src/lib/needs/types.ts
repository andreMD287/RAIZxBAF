/**
 * Una necesidad es algo concreto para lo que la fundación pide donaciones todo
 * el año: el arriendo, la comida, los materiales. No tiene plazo ni contrato:
 * el dinero llega directo a la cuenta de la fundación con una marca que dice
 * para qué es.
 */
export interface Need {
  /** Identificador. Es también el memo que llevan sus donaciones. */
  id: string;
  title: string;
  /** Una frase sobre para qué sirve. */
  description: string;
  /** Lo que hace falta cada mes, en USDC y como texto; null si no se fija una meta. */
  monthlyGoal: string | null;
  /** Falso cuando la fundación deja de pedir para esto. Lo ya donado se sigue mostrando. */
  active: boolean;
  createdAt: string;
}

/** Memo de las donaciones que la fundación puede usar en lo que más haga falta. */
export const GENERAL_ID = "GENERAL";

/** Lo que el sitio muestra de cada necesidad, con lo recibido leído de la red. */
export interface NeedView {
  id: string;
  title: string;
  description: string;
  monthlyGoal: number | null;
  active: boolean;
  /** Recibido desde que existe. */
  raisedTotal: number;
  /** Recibido en el mes en curso, hora de Colombia. */
  raisedThisMonth: number;
  donations: number;
}

/** Lo recibido para usar donde más se necesite, que es lo que se le muestra a quien dona. */
export interface GeneralFund {
  /** Recibido desde que existe. */
  raisedTotal: number;
  /** Recibido en el mes en curso, hora de Colombia. */
  raisedThisMonth: number;
  donations: number;
}

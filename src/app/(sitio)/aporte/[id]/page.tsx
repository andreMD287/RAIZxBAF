import type { Metadata } from "next";
import { Suspense } from "react";
import { LockMatch } from "@/components/LockMatch";

export const metadata: Metadata = {
  title: "Bloquear el aporte de contrapartida",
  description: "Quien pone la contrapartida de una campaña la bloquea aquí con su billetera.",
  robots: { index: false },
};

/** La página que la fundación le comparte a quien va a poner el aporte de contrapartida. */
export default function LockMatchRoute() {
  return (
    <Suspense>
      <LockMatch />
    </Suspense>
  );
}

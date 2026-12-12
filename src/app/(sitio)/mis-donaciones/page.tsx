import type { Metadata } from "next";
import { MyDonations } from "@/components/income/MyDonations";
import { PAGE } from "@/components/ui";

export const metadata: Metadata = {
  title: "Mis donaciones",
  description: "Las donaciones que hiciste desde tu billetera, con su comprobante público.",
};

export default function MyDonationsPage() {
  return (
    <main className={`${PAGE} flex flex-col gap-8 py-10 sm:gap-12 sm:py-16`}>
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl">
          Mis donaciones
        </h1>
        <p className="max-w-[60ch] text-lg text-muted-foreground sm:text-xl">
          Cada donación que hiciste queda guardada en la red de Stellar, a nombre de tu billetera.
        </p>
      </header>
      <MyDonations />
    </main>
  );
}

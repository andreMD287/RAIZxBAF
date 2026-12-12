import type { Metadata } from "next";
import { MyDonations } from "@/components/income/MyDonations";
import { PageIntro } from "@/components/site/PageIntro";
import { PAGE } from "@/components/ui";

export const metadata: Metadata = {
  title: "Mis donaciones",
  description: "Las donaciones que hiciste desde tu billetera, con su comprobante público.",
};

export default function MyDonationsPage() {
  return (
    <main className={`${PAGE} flex flex-col gap-10 overflow-x-clip py-10 sm:gap-14 sm:py-14`}>
      <PageIntro title="Mis donaciones">
        Cada donación que hiciste queda guardada en la red de Stellar, a nombre de tu billetera.
      </PageIntro>
      <MyDonations />
    </main>
  );
}

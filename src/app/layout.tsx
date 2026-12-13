import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree, Geist_Mono } from "next/font/google";
import { Toaster } from "sileo";
import { foundation } from "@/content/foundation";
import "./globals.css";

/** Titulares y cifras. */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

/** Texto corrido. */
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

/** Solo para direcciones de billetera. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Dirección pública del sitio, para que los enlaces compartidos lleven su imagen. */
const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const DESCRIPTION =
  "Dona a la fundación para lo que más necesita, sigue cada donación en la red de Stellar y revisa sus cuentas cuando quieras.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${foundation.name}: dona y mira a dónde llega`,
    template: `%s | ${foundation.shortName}`,
  },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: foundation.name,
    title: `${foundation.name}: dona y mira a dónde llega`,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${bricolage.variable} ${figtree.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Sin JavaScript nada se queda oculto esperando su animación. */}
        <noscript>
          <style>{`[data-in="false"] .rise-word,[data-in="false"] .rise-block,.rise-block[data-in="false"],[data-in="false"] .stamp{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
        <Toaster position="top-center" theme="light" />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { Toaster } from "sileo";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Donación de contrapartida por meta",
  description:
    "Un aporte queda bloqueado en Stellar y solo se entrega a la fundación cuando la comunidad cumple la meta.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${figtree.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster position="top-center" theme="light" />
      </body>
    </html>
  );
}

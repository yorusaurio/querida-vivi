import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import { Suspense } from "react";
import { HeaderFallback, SiteHeader } from "@/components/layout/site-header";
import { SupportGate } from "@/components/support/support-gate";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const siteUrl = "https://querida-vivi.netlify.app";
const description = "Un espacio privado para compartir historias, recuerdos y palabras con Vivi.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Querida Vivi",
    template: "%s · Querida Vivi",
  },
  description,
  applicationName: "Querida Vivi",
  openGraph: {
    title: "Querida Vivi",
    description,
    url: siteUrl,
    siteName: "Querida Vivi",
    locale: "es_PE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Querida Vivi",
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geist.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full antialiased">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-3 focus:py-2"
        >
          Saltar al contenido
        </a>
        <Suspense fallback={<HeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main id="contenido">{children}</main>
        <Suspense fallback={null}>
          <SupportGate />
        </Suspense>
      </body>
    </html>
  );
}

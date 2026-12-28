import { SelectorFlotante } from "@/lib/idioma/idioma";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

// El nombre de la variable se mantiene: la usan los estilos globales.
const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Tipografía display (títulos).
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PrimerPaso: tu cuenta en dólares y tu primer crédito",
  description:
    "Envía, recibe y cobra en dólares al instante desde Bolivia. Con tu ahorro como garantía, pide tu primer crédito y construye tu historial.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      // Next quita el desplazamiento suave al cambiar de página: cada pantalla empieza arriba al instante.
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-ink">
        {children}
        <Suspense fallback={null}>
          <SelectorFlotante />
        </Suspense>
      </body>
    </html>
  );
}

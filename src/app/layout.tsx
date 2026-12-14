import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "@/styles/tokens.css";
import "@/styles/reset.css";
import "./globals.css";
import CartDrawer from "@/components/cart/CartDrawer";
import CartProvider from "@/components/cart/CartProvider";
import Footer from "@/components/layout/Footer";
import NavBar from "@/components/layout/NavBar";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, getSiteUrl } from "@/lib/site";

// Tipografías autoalojadas por next/font: `display: swap` y fallback con métricas ajustadas
// (evita el salto de layout al cargar). Exponen variables CSS que consume `tokens.css`.
// Fraunces solo se usa en títulos (peso 600): un único peso estático pesa mucho menos que la variable.
const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "600",
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        <CartProvider>
          {/* `data-store-chrome`: el panel de administración los oculta (ver globals.css, EH-68). */}
          <div data-store-chrome>
            <NavBar />
            <CartDrawer />
          </div>
          {children}
          <div data-store-chrome>
            <Footer />
          </div>
        </CartProvider>
        <div data-store-chrome>
          <WhatsAppButton />
        </div>
      </body>
    </html>
  );
}

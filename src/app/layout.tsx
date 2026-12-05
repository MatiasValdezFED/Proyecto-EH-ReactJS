import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import CartProvider from "@/components/cart/CartProvider";
import Footer from "@/components/layout/Footer";
import NavBar from "@/components/layout/NavBar";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, getSiteUrl } from "@/lib/site";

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
    <html lang="es">
      <body>
        <CartProvider>
          <NavBar />
          {children}
          <Footer />
        </CartProvider>
        <WhatsAppButton />
      </body>
    </html>
  );
}

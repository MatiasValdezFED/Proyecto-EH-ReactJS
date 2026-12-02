import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import CartProvider from "@/components/cart/CartProvider";
import NavBar from "@/components/layout/NavBar";
import WhatsAppButton from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = {
  title: "Entre Hilos Mercería",
  description: "Entre Hilos - Tienda online",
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
        </CartProvider>
        <WhatsAppButton />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Carrito | Entre Hilos Mercería",
};

export default function CartPage() {
  return <CartView />;
}

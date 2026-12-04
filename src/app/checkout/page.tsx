import type { Metadata } from "next";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = {
  title: "Finalizar compra | Entre Hilos Mercería",
};

export default function CheckoutPage() {
  return <CheckoutForm />;
}

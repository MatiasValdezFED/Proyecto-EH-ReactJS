import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "¡Gracias por tu compra! | Entre Hilos Mercería",
};

type SuccessPageProps = {
  searchParams: Promise<{ order?: string | string[] }>;
};

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const { order } = await searchParams;
  // Sin un número de orden no hay nada que mostrar: se vuelve al catálogo.
  if (typeof order !== "string" || order === "") {
    redirect("/");
  }

  return (
    <div className="cartActions checkoutSuccess">
      <h1>¡Gracias por tu compra!</h1>
      <p className="order">
        Número de orden: <strong>{order}</strong>
      </p>
      <Link className="carritoFinalizar" href="/">
        Seguir comprando
      </Link>
    </div>
  );
}

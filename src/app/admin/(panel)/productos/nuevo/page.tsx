import type { Metadata } from "next";
import PageHeader from "@/components/admin/PageHeader";
import ProductForm from "@/components/admin/products/ProductForm";
import { Card } from "@/components/ui";
import { requireAdmin } from "@/lib/session";

// Sin `metadata` estática (ver "Panel de administración" en CLAUDE.md).
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: "Cargar un producto" };
}

export default async function NewProductPage() {
  // Cada página del panel verifica la sesión por su cuenta: el layout no alcanza.
  await requireAdmin();

  return (
    <>
      <PageHeader
        title="Cargar un producto"
        text="Completá los datos. Podés cambiarlos más tarde."
      />
      <Card as="section" padding="md" aria-label="Datos del producto">
        <ProductForm />
      </Card>
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/admin/PageHeader";
import ProductForm from "@/components/admin/products/ProductForm";
import { Card } from "@/components/ui";
import { getAdminProductById } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/session";

// Sin `metadata` estática (ver "Panel de administración" en CLAUDE.md).
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: "Editar producto" };
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  // Cada página del panel verifica la sesión por su cuenta: el layout no alcanza.
  await requireAdmin();
  const { id } = await params;
  const product = await getAdminProductById(id);
  // Un id inexistente (o borrado) responde con la página 404.
  if (!product) notFound();

  return (
    <>
      <PageHeader title="Editar producto" text={product.title} />
      <Card as="section" padding="md" aria-label="Datos del producto">
        <ProductForm
          product={{
            id: product.id,
            title: product.title,
            category: product.category,
            description: product.description,
            priceCents: product.priceCents,
            stock: product.stock,
            imageUrl: product.imageUrl,
            published: product.published,
          }}
        />
      </Card>
    </>
  );
}

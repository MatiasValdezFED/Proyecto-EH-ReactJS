import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/admin/PageHeader";
import ProductActions from "@/components/admin/products/ProductActions";
import ProductForm from "@/components/admin/products/ProductForm";
import { Card } from "@/components/ui";
import { PublishedBadge } from "@/components/admin/products/ProductStatusBadges";
import { getAdminProductById } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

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
        {/* Con `key`, si se oculta o muestra desde las acciones de abajo el formulario se recarga con el estado nuevo. */}
        <ProductForm
          key={String(product.published)}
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
      <Card as="section" padding="md" aria-labelledby="retirar-producto" className={styles.retire}>
        <h2 id="retirar-producto" className={styles.retireTitle}>
          Retirar de la venta <PublishedBadge published={product.published} />
        </h2>
        <p className={styles.retireText}>
          Ocultar saca el producto de la tienda sin perder nada: los pedidos que ya se hicieron
          siguen igual y lo podés volver a mostrar cuando quieras. Eliminar solo se puede si nunca
          se pidió. Guardá antes los cambios del formulario: al ocultar o mostrar se recarga.
        </p>
        <ProductActions
          productId={product.id}
          title={product.title}
          published={product.published}
          afterDelete="list"
        />
      </Card>
    </>
  );
}

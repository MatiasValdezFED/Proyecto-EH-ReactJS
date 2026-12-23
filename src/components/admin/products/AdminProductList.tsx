import ProductImage from "@/components/products/ProductImage";
import { Button, Card } from "@/components/ui";
import { adminEditProductPath } from "@/lib/admin-paths";
import type { AdminProductRow } from "@/lib/admin-products";
import { CATEGORIES } from "@/lib/categories";
import { formatDate, formatPrice } from "@/lib/format";
import styles from "./AdminProductList.module.css";
import { NoPhotoBadge, PublishedBadge, StockBadge } from "./ProductStatusBadges";
import ProductActions from "./ProductActions";
import StockAdjuster from "./StockAdjuster";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(({ slug, label }) => [slug, label]),
);

function Thumbnail({ product }: { product: AdminProductRow }) {
  // Decorativa (alt vacío): el nombre del producto está justo al lado.
  return (
    <ProductImage
      src={product.imageUrl}
      alt=""
      width={56}
      height={56}
      sizes="56px"
      className={styles.thumb}
    />
  );
}

/**
 * Productos de la página actual. En escritorio es una tabla; en el celular, tarjetas (una tabla de
 * siete columnas obligaría a deslizar de costado). Son dos presentaciones del mismo dato y el CSS
 * muestra una u otra: la oculta no está en el árbol de accesibilidad.
 *
 * Cada producto trae sus acciones: editar (EH-73), ajustar el stock (EH-73), ocultar o mostrar y
 * eliminar (EH-74).
 */
export default function AdminProductList({ products }: { products: AdminProductRow[] }) {
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className="sr-only">Productos cargados</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Imagen</span>
              </th>
              <th scope="col">Producto</th>
              <th scope="col">Categoría</th>
              <th scope="col" className={styles.number}>
                Precio
              </th>
              <th scope="col">Stock</th>
              <th scope="col">Estado</th>
              <th scope="col">Cargado</th>
              <th scope="col">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} data-hidden={product.published ? undefined : "true"}>
                <td className={styles.imageCell}>
                  <Thumbnail product={product} />
                </td>
                <th scope="row" className={styles.name}>
                  {product.title}
                </th>
                <td>{CATEGORY_LABELS[product.category] ?? product.category}</td>
                <td className={styles.number}>{formatPrice(product.priceCents)}</td>
                <td>
                  <span className={styles.stockCell}>
                    <StockAdjuster
                      key={`${product.id}-${product.stock}`}
                      productId={product.id}
                      title={product.title}
                      stock={product.stock}
                    />
                    <StockBadge stock={product.stock} />
                  </span>
                </td>
                <td>
                  <span className={styles.stockCell}>
                    <PublishedBadge published={product.published} />
                    <NoPhotoBadge imageUrl={product.imageUrl} />
                  </span>
                </td>
                <td className={styles.date}>{formatDate(product.createdAt)}</td>
                <td className={styles.actions}>
                  <span className={styles.actionGroup}>
                    <Button href={adminEditProductPath(product.id)} variant="secondary" size="sm">
                      Editar <span className="sr-only">{product.title}</span>
                    </Button>
                    <ProductActions
                      productId={product.id}
                      title={product.title}
                      published={product.published}
                    />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className={styles.cards} aria-label="Productos cargados">
        {products.map((product) => (
          <Card
            as="li"
            key={product.id}
            padding="sm"
            className={styles.card}
            data-hidden={product.published ? undefined : "true"}
          >
            <Thumbnail product={product} />
            <div className={styles.body}>
              <p className={styles.cardName}>{product.title}</p>
              <p className={styles.meta}>
                {CATEGORY_LABELS[product.category] ?? product.category} ·{" "}
                <span className={styles.price}>{formatPrice(product.priceCents)}</span>
              </p>
              <div className={styles.stockRow}>
                <span className={styles.meta}>Stock</span>
                <StockAdjuster
                  key={`${product.id}-${product.stock}`}
                  productId={product.id}
                  title={product.title}
                  stock={product.stock}
                />
              </div>
              <p className={styles.badges}>
                <StockBadge stock={product.stock} />
                <PublishedBadge published={product.published} />
                <NoPhotoBadge imageUrl={product.imageUrl} />
              </p>
              <p className={styles.date}>Cargado el {formatDate(product.createdAt)}</p>
              <p className={styles.cardActions}>
                <Button href={adminEditProductPath(product.id)} variant="secondary" size="sm">
                  Editar <span className="sr-only">{product.title}</span>
                </Button>
                <ProductActions
                  productId={product.id}
                  title={product.title}
                  published={product.published}
                />
              </p>
            </div>
          </Card>
        ))}
      </ul>
    </>
  );
}

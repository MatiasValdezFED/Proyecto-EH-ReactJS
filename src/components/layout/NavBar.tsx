"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FaBars } from "react-icons/fa6";
import { CART_DRAWER_ID } from "@/components/cart/CartDrawer";
import { useCart } from "@/components/cart/CartProvider";
import { Container, Drawer, IconButton } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { CATEGORIES } from "@/lib/categories";
import AccountMenu from "./AccountMenu";
import CartWidget from "./CartWidget";
import HeaderSearch from "./HeaderSearch";
import styles from "./NavBar.module.css";
import { useScrolled } from "./useScrolled";

/** Desde este ancho las categorías van en el encabezado; debajo, en el panel lateral. */
const DESKTOP_QUERY = "(min-width: 64rem)";

const MENU_ID = "menu-categorias";

const LINKS = [
  ...CATEGORIES.map(({ slug, label }) => ({ href: `/category/${slug}`, label })),
  { href: "/nosotros", label: "Nosotros" },
];

function NavLinks({
  pathname,
  onNavigate,
  variant,
}: {
  pathname: string | null;
  onNavigate?: () => void;
  variant: "bar" | "drawer";
}) {
  return (
    <ul className={cx(styles.links, variant === "drawer" && styles.drawerLinks)}>
      {LINKS.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            className={styles.link}
            // El panel está siempre en el DOM, apenas fuera de pantalla: sin esto Next prefetchearía
            // todos sus enlaces en cada página. Al tocar uno igual se precarga.
            prefetch={variant === "drawer" ? false : undefined}
            aria-current={pathname === href ? "page" : undefined}
            onClick={onNavigate}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Encabezado del sitio. Queda fijo arriba y se compacta al hacer scroll (la altura que ocupa en el
 * flujo no cambia, así que el contenido no salta). Desde 1024 px las categorías van en la barra; por
 * debajo, en un panel lateral. El carrito y el buscador están siempre visibles.
 */
export default function NavBar() {
  const pathname = usePathname();
  const scrolled = useScrolled();
  const { drawerOpen, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // El panel se cierra al navegar...
  const [seenPathname, setSeenPathname] = useState(pathname);
  if (pathname !== seenPathname) {
    setSeenPathname(pathname);
    setMenuOpen(false);
  }

  // ...y si la ventana crece hasta mostrar las categorías en la barra (sin esto quedaría abierto
  // e invisible, con la página bloqueada).
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(DESKTOP_QUERY);
    const handleChange = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  return (
    <header className={styles.header} data-scrolled={scrolled}>
      <div className={styles.bar}>
        <Container className={styles.inner}>
          <Link href="/" className={styles.brand}>
            <Image
              className={styles.logo}
              src="/images/logo.jpg"
              alt="Entre Hilos Logo"
              width={90}
              height={90}
              priority
            />
          </Link>

          <nav aria-label="Principal" className={styles.desktopNav}>
            <NavLinks pathname={pathname} variant="bar" />
          </nav>

          <div className={styles.actions}>
            <HeaderSearch />
            <AccountMenu />
            {/* El carrito queda fuera del panel para que se vea siempre. Abre el mini-carrito; la
                página completa (/cart) se alcanza con "Ver carrito" dentro de él. */}
            <button
              type="button"
              className={styles.cartButton}
              aria-label="Abrir carrito"
              aria-expanded={drawerOpen}
              aria-controls={CART_DRAWER_ID}
              aria-haspopup="dialog"
              onClick={openDrawer}
            >
              <CartWidget />
            </button>
            <IconButton
              label="Abrir menú de categorías"
              className={styles.menuToggle}
              aria-expanded={menuOpen}
              aria-controls={MENU_ID}
              aria-haspopup="dialog"
              onClick={() => setMenuOpen(true)}
            >
              <FaBars />
            </IconButton>
          </div>
        </Container>
      </div>

      <Drawer id={MENU_ID} open={menuOpen} onClose={closeMenu} title="Menú">
        <nav aria-label="Categorías">
          <NavLinks pathname={pathname} onNavigate={closeMenu} variant="drawer" />
        </nav>
      </Drawer>
    </header>
  );
}

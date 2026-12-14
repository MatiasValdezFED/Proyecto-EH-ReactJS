"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaBoxOpen, FaHouse, FaUser } from "react-icons/fa6";
import { ADMIN_ACCOUNT_PATH, ADMIN_HOME, ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import styles from "./AdminNav.module.css";

/** Secciones del panel. Las pantallas nuevas (productos, pedidos) se suman acá. */
const ITEMS = [
  { href: ADMIN_HOME, label: "Inicio", icon: <FaHouse /> },
  { href: ADMIN_PRODUCTS_PATH, label: "Productos", icon: <FaBoxOpen /> },
  { href: ADMIN_ACCOUNT_PATH, label: "Mi cuenta", icon: <FaUser /> },
] as const;

/** Inicio solo está activo en `/admin`; las demás secciones también en sus subpáginas. */
function isActive(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === ADMIN_HOME) return pathname === ADMIN_HOME;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Navegación del panel. Es un único `<nav>`: barra lateral en escritorio y barra inferior fija en el
 * celular (el pulgar la alcanza), según el ancho. Marca la sección actual con `aria-current`.
 */
export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del panel" className={styles.nav}>
      <ul className={styles.list}>
        {ITEMS.map(({ href, label, icon }) => (
          <li key={href} className={styles.item}>
            <Link
              href={href}
              className={styles.link}
              aria-current={isActive(pathname, href) ? "page" : undefined}
            >
              <span className={styles.icon} aria-hidden="true">
                {icon}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

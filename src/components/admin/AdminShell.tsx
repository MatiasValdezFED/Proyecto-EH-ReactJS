import Image from "next/image";
import Link from "next/link";
import { FaStore } from "react-icons/fa6";
import AdminNav from "./AdminNav";
import styles from "./AdminShell.module.css";
import SignOutButton from "./SignOutButton";

/**
 * Estructura del panel: encabezado con el nombre del panel, el enlace a la tienda, quién ingresó y
 * "Salir"; navegación (lateral o inferior) y el contenido. El encabezado y la navegación son de
 * lectura y no traen datos del panel: la verificación de sesión sigue siendo de cada página.
 */
export default function AdminShell({
  userName,
  children,
}: Readonly<{ userName: string; children: React.ReactNode }>) {
  return (
    <div className={styles.shell} data-admin-screen>
      <a href="#contenido-del-panel" className={styles.skip}>
        Ir al contenido
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/admin" className={styles.brand}>
            <Image
              className={styles.logo}
              src="/images/logo.jpg"
              alt=""
              width={44}
              height={44}
              priority
            />
            <span className={styles.brandName}>
              <span className={styles.shopName}>Entre Hilos · </span>Panel
            </span>
          </Link>

          <div className={styles.actions}>
            <Link href="/" className={styles.storeLink}>
              <FaStore aria-hidden="true" />
              Ver la tienda
            </Link>
            <span className={styles.userName}>{userName}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className={styles.body}>
        <AdminNav />
        <main id="contenido-del-panel" className={styles.main} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

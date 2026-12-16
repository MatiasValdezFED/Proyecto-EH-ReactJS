"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { FaRegUser } from "react-icons/fa6";
import { authClient } from "@/lib/auth-client";
import { loginHref } from "@/lib/safe-redirect";
import styles from "./AccountMenu.module.css";

const SIGN_OUT_ERROR = "No pudimos cerrar la sesión. Probá de nuevo.";

/** Primera letra del nombre (o del email) para el círculo que reemplaza a la foto. */
function initialOf(name: string | null | undefined, email: string | null | undefined) {
  const source = (name?.trim() || email?.trim() || "?").charAt(0);
  return source.toLocaleUpperCase("es");
}

function Avatar({ image, initial }: { image: string | null | undefined; initial: string }) {
  const [failed, setFailed] = useState(false);
  // La foto de Google es opcional y a veces no carga: se cae a la inicial.
  if (image && !failed) {
    return (
      <Image
        className={styles.avatarImage}
        src={image}
        alt=""
        width={36}
        height={36}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={styles.avatarInitial} aria-hidden="true">
      {initial}
    </span>
  );
}

/**
 * Cuenta de quien compra, en el encabezado (EH-66). Sin sesión: enlace "Ingresar" que vuelve a la
 * página actual. Con sesión: botón con la foto y el nombre que abre un panel con "Cerrar sesión".
 *
 * Es un patrón de _disclosure_ (botón con `aria-expanded` + panel), no un `role="menu"`: así se usa
 * con Tab y Enter como cualquier botón, sin manejar flechas. Escape cierra y devuelve el foco al
 * botón; tocar afuera o salir con Tab también cierra.
 *
 * La sesión se consulta desde el navegador (`useSession`) y no en el servidor: leerla en el layout
 * (con `headers()`) volvería dinámicas todas las páginas de la tienda.
 */
export default function AccountMenu() {
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, startTransition] = useTransition();

  // Cierra al tocar afuera.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  // Cierra al navegar.
  const [seenPathname, setSeenPathname] = useState(pathname);
  if (pathname !== seenPathname) {
    setSeenPathname(pathname);
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  function handleBlur(event: React.FocusEvent) {
    // El foco pasó a otro elemento fuera del botón y del panel (Tab hacia otro lado): se cierra.
    // Sin destino (`relatedTarget` nulo) no se cierra: pasa cuando el elemento enfocado se deshabilita
    // o desaparece, y cerrar ahí ocultaría el mensaje de error de "Cerrar sesión". Tocar afuera ya lo
    // cubre el `pointerdown` de arriba.
    const next = event.relatedTarget as Node | null;
    if (open && next && !containerRef.current?.contains(next)) setOpen(false);
  }

  function handleSignOut() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const { error: authError } = await authClient.signOut();
        if (authError) {
          setError(SIGN_OUT_ERROR);
          return;
        }
        setOpen(false);
        router.refresh();
      } catch {
        setError(SIGN_OUT_ERROR);
      } finally {
        busy.current = false;
      }
    });
  }

  // Mientras se consulta la sesión se reserva el lugar (sin saltos de diseño) y no se muestra nada.
  if (loadingSession) return <span className={styles.placeholder} aria-hidden="true" />;

  if (!session) {
    return (
      <Link href={loginHref(pathname)} className={styles.login} prefetch={false}>
        <FaRegUser aria-hidden="true" focusable="false" />
        <span className={styles.loginText}>Ingresar</span>
      </Link>
    );
  }

  const { name, email, image } = session.user;
  const displayName = name?.trim() || email;

  return (
    <div
      ref={containerRef}
      className={styles.account}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Cuenta de ${displayName}`}
        onClick={() => setOpen((current) => !current)}
      >
        <Avatar image={image} initial={initialOf(name, email)} />
        <span className={styles.name}>{displayName}</span>
      </button>

      <div id={panelId} className={styles.panel} hidden={!open}>
        <p className={styles.panelName}>{displayName}</p>
        {name?.trim() && email && <p className={styles.panelEmail}>{email}</p>}
        <button
          type="button"
          className={styles.signOut}
          onClick={handleSignOut}
          // `aria-disabled` y no `disabled`: así el botón no pierde el foco mientras espera.
          aria-disabled={isSigningOut}
        >
          {isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
        </button>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

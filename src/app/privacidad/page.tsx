import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { STORE_INFO } from "@/lib/config";
import { buildOpenGraph } from "@/lib/seo";
import { SITE_TITLE } from "@/lib/site";
import styles from "./page.module.css";

const DESCRIPTION = `Qué datos guarda ${SITE_TITLE} cuando ingresás con Google, para qué los usa y cómo pedir que los borremos.`;

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: DESCRIPTION,
  openGraph: buildOpenGraph({ title: "Política de privacidad", description: DESCRIPTION }),
};

/**
 * Política de privacidad (EH-66). Texto simple y en español: qué datos se guardan, para qué y cómo
 * pedir su borrado. El contacto sale de `STORE_INFO` (datos ficticios hasta que se carguen los reales).
 * Es la página que enlazan la pantalla de ingreso y la de consentimiento de Google.
 */
export default function PrivacidadPage() {
  return (
    <main className={styles.page}>
      <Container size="narrow">
        <article className={styles.article}>
          <h1 className={styles.title}>Política de privacidad</h1>
          <p className={styles.lead}>
            En {SITE_TITLE} cuidamos tus datos. Acá te contamos, sin vueltas, qué guardamos cuando
            ingresás con Google, para qué lo usamos y cómo pedirnos que lo borremos.
          </p>

          <section aria-labelledby="que-guardamos">
            <h2 id="que-guardamos" className={styles.heading}>
              Qué datos guardamos
            </h2>
            <p>
              Si ingresás con tu cuenta de Google, guardamos solo estos tres datos de tu perfil:
            </p>
            <ul>
              <li>tu nombre,</li>
              <li>tu email,</li>
              <li>tu foto de perfil.</li>
            </ul>
            <p>
              No recibimos ni guardamos tu contraseña de Google, y no accedemos a tu correo, tus
              contactos ni a ningún otro servicio de tu cuenta.
            </p>
            <p>
              Ingresar es <strong>opcional</strong>: podés comprar sin crear una cuenta. En ese caso
              solo guardamos los datos que cargás al hacer el pedido (nombre, teléfono, email y lo
              que pediste), para poder preparar y coordinar tu compra.
            </p>
          </section>

          <section aria-labelledby="para-que">
            <h2 id="para-que" className={styles.heading}>
              Para qué los usamos
            </h2>
            <ul>
              <li>Reconocerte cuando volvés al sitio y mostrarte tu nombre y tu foto.</li>
              <li>Mantener tu sesión abierta de forma segura (usamos una cookie de sesión).</li>
            </ul>
            <p>
              No vendemos ni cedemos tus datos a terceros, y no los usamos para publicidad. Los
              guardamos en una base de datos del servicio que aloja el sitio, solo mientras tengas
              cuenta.
            </p>
          </section>

          <section aria-labelledby="borrado">
            <h2 id="borrado" className={styles.heading}>
              Cómo pedir que borremos tus datos
            </h2>
            <p>
              Escribinos a <a href={`mailto:${STORE_INFO.email}`}>{STORE_INFO.email}</a> desde el
              email de tu cuenta y pedinos que la eliminemos. Borramos tu nombre, tu email y tu foto
              de perfil. También podés pedirnos una copia de lo que guardamos o corregirlo.
            </p>
            <p>
              Los pedidos que ya hiciste se conservan el tiempo necesario para atenderlos y para
              cumplir con las obligaciones del comercio.
            </p>
          </section>

          <section aria-labelledby="cambios">
            <h2 id="cambios" className={styles.heading}>
              Cambios en esta política
            </h2>
            <p>
              Si cambiamos algo importante, lo vamos a actualizar acá. Podés volver a leerla cuando
              quieras.
            </p>
          </section>

          <p className={styles.back}>
            <Link href="/ingresar">Volver a ingresar</Link>
          </p>
        </article>
      </Container>
    </main>
  );
}

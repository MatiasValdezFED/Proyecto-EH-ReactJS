import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Card, Container } from "@/components/ui";
import { isGoogleConfigured } from "@/lib/auth-options";
import { RETURN_PARAM, safeReturnPath } from "@/lib/safe-redirect";
import { getSession } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Ingresar",
  description:
    "Ingresá a Entre Hilos con tu cuenta de Google. Es opcional: podés comprar sin cuenta.",
  // Pantalla de servicio: no aporta nada en los buscadores.
  robots: { index: false, follow: true },
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Mensaje único para cualquier falla: no revela si un email ya tiene cuenta (ni cuál es admin). */
const ERROR_MESSAGE =
  "No pudimos completar el ingreso con Google. Probá de nuevo; si el problema sigue, podés comprar sin cuenta.";

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  // El destino sale de la URL, que cualquiera puede armar: solo se acepta una ruta propia.
  const returnTo = safeReturnPath(params[RETURN_PARAM]);

  // Quien ya ingresó no necesita esta pantalla.
  const session = await getSession();
  if (session) redirect(returnTo);

  const errorUrl = `/ingresar?error=google${
    returnTo === "/" ? "" : `&${RETURN_PARAM}=${encodeURIComponent(returnTo)}`
  }`;
  const hasError = params.error !== undefined;
  const googleAvailable = isGoogleConfigured(process.env);

  return (
    <main className={styles.page}>
      <Container size="narrow">
        <header className={styles.header}>
          <h1 className={styles.title}>Ingresar</h1>
          <p className={styles.lead}>
            Creá tu cuenta o ingresá con un clic usando Google. Es opcional:{" "}
            <strong>podés comprar sin cuenta</strong> y todo sigue funcionando igual.
          </p>
        </header>

        <Card as="section" padding="md" aria-label="Ingreso con Google" className={styles.card}>
          {hasError && (
            <p role="alert" className={styles.error}>
              {ERROR_MESSAGE}
            </p>
          )}

          {googleAvailable ? (
            <GoogleSignInButton returnTo={returnTo} errorUrl={errorUrl} />
          ) : (
            <p className={styles.unavailable}>
              El ingreso con Google no está disponible en este momento. Podés seguir comprando sin
              cuenta.
            </p>
          )}

          <p className={styles.legal}>
            Al ingresar guardamos tu nombre, tu email y tu foto de perfil de Google. Leé cómo los
            usamos en la <Link href="/privacidad">política de privacidad</Link>.
          </p>
        </Card>

        <p className={styles.back}>
          <Link href={returnTo}>Seguir sin ingresar</Link>
        </p>
      </Container>
    </main>
  );
}

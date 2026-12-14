/**
 * Mensajes de error para los scripts de línea de comandos (`scripts/`), pensados para que quien los
 * corre vea **el motivo real** sin que se filtre ninguna credencial.
 */

/**
 * Revisa que `DATABASE_URL` tenga forma de URL de Postgres. Devuelve el problema en español o `null`
 * si está bien. Nunca incluye el valor en el mensaje: trae la contraseña de la base.
 */
export function checkDatabaseUrl(value: string): string | null {
  if (/[<>]/.test(value)) {
    return "DATABASE_URL tiene los símbolos < >: eran un marcador del ejemplo, no van en el valor.";
  }
  let protocol: string;
  try {
    protocol = new URL(value).protocol;
  } catch {
    return "DATABASE_URL no es una URL válida (debe empezar con postgresql://).";
  }
  if (protocol !== "postgresql:" && protocol !== "postgres:") {
    return "DATABASE_URL debe empezar con postgresql://.";
  }
  return null;
}

/** Sigue la cadena `cause` hasta el error de más abajo, que suele traer el motivo real. */
function rootCause(error: unknown): unknown {
  let current = error;
  for (let depth = 0; depth < 10; depth++) {
    const next = (current as { cause?: unknown } | null)?.cause;
    if (next === undefined || next === null) break;
    current = next;
  }
  return current;
}

/**
 * Texto para mostrar cuando falla un script. Drizzle envuelve los errores de la base en un
 * "Failed query: ... params: ..." que esconde la causa y repite los parámetros (con el hash de la
 * contraseña en un alta): se muestra la causa y no ese mensaje. Antes de devolver el texto se tapan
 * los `secrets` y cualquier connection string.
 */
export function describeScriptError(error: unknown, secrets: (string | undefined)[] = []): string {
  const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
  const outer = message(error);
  const root = rootCause(error);

  let text = outer;
  if (/^Failed query:/.test(outer)) {
    const cause = root !== error ? message(root) : "";
    text = `Falló una consulta a la base de datos.${cause ? ` Causa: ${cause}` : ""}`;
  }

  for (const secret of secrets) {
    if (secret && secret.length >= 4) text = text.split(secret).join("***");
  }
  return text.replace(/postgres(?:ql)?:\/\/[^\s"'()]+/gi, "postgresql://***");
}

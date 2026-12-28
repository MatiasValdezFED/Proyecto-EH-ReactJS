/**
 * Resumen de un error para los logs del servidor, **sin datos personales** (EH-77).
 *
 * El error de una consulta de Drizzle (`DrizzleQueryError`) lleva en su `message` la consulta SQL y
 * los **valores de sus parámetros**: si falla el `INSERT` de una orden, ahí van el nombre, el teléfono
 * y el email del cliente, que terminarían en los logs de Vercel. Tampoco se registra el `message` ni
 * el `detail` de Postgres (`Key (email)=(ana@…) already exists`). Se deja lo útil para diagnosticar:
 * el tipo de error y el código de Postgres, la restricción y la tabla, mirando también la cadena de
 * `cause`.
 */
export type SafeErrorSummary = {
  name: string;
  /** Código de Postgres (`23503` = clave foránea, `23505` = duplicado, etc.). */
  code?: string;
  constraint?: string;
  table?: string;
};

const MAX_DEPTH = 4;

const text = (value: unknown): string | undefined =>
  typeof value === "string" && /^[\w.$-]{1,100}$/.test(value) ? value : undefined;

export function summarizeError(error: unknown): SafeErrorSummary {
  const summary: SafeErrorSummary = {
    name: error instanceof Error ? text(error.name) || "Error" : typeof error,
  };
  let current: unknown = error;
  for (let depth = 0; current && typeof current === "object" && depth < MAX_DEPTH; depth++) {
    const source = current as Record<string, unknown>;
    summary.code ??= text(source.code);
    summary.constraint ??= text(source.constraint);
    summary.table ??= text(source.table);
    current = source.cause;
  }
  return summary;
}

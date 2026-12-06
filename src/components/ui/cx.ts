/** Une nombres de clase descartando los valores vacíos (`false`, `null`, `undefined`). */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

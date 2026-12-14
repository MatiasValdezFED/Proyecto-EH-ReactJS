import { STORE_TIME_ZONE } from "./config";

const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

/** Formatea un precio en centavos como pesos argentinos: `150000` → `"$ 1.500,00"`. */
export function formatPrice(cents: number): string {
  return priceFormatter.format(cents / 100);
}

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  // La hora del local, no la del servidor (en Vercel es UTC): un producto cargado a la noche no cambia de día.
  timeZone: STORE_TIME_ZONE,
});

/** Formatea una fecha como se escribe en Argentina: `"14/12/2026"`, en la hora del local. */
export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

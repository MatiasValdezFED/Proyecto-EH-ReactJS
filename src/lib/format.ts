const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

/** Formatea un precio en centavos como pesos argentinos: `150000` → `"$ 1.500,00"`. */
export function formatPrice(cents: number): string {
  return priceFormatter.format(cents / 100);
}

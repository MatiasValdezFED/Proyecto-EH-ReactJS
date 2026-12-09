/** Teléfono del local para WhatsApp, con código de país y sin "+" ni espacios. */
export const WHATSAPP_PHONE = "5493516104002";

export const WHATSAPP_URL = `https://api.whatsapp.com/send/?phone=${WHATSAPP_PHONE}`;

/** Franja horaria de apertura: "HH:MM" en horario de Argentina, `end` excluido (a las 20:00 ya está cerrado). */
export type StoreTimeRange = { readonly start: string; readonly end: string };

/** Un grupo de días con el mismo horario. `days` usa los números de `Date.getDay()`: 0 domingo … 6 sábado. */
export type StoreHoursGroup = {
  /** Texto que se muestra ("Lunes a viernes"). */
  readonly label: string;
  readonly days: readonly number[];
  /** Franjas abiertas del día; vacío = cerrado todo el día. */
  readonly ranges: readonly StoreTimeRange[];
};

/** Zona horaria del local: Argentina no tiene horario de verano, así que el desfase es siempre UTC−3. */
export const STORE_TIME_ZONE = "America/Argentina/Buenos_Aires";

/**
 * Datos del local que se muestran en `/nosotros` y en el footer.
 *
 * ⚠️ DATOS FICTICIOS: son de ejemplo para poder armar y probar la pantalla. Hay que reemplazarlos
 * por los reales de la mercería (dirección, horarios, mapa e email) antes de usar el sitio de verdad.
 */
export const STORE_INFO = {
  address: "Av. Ejemplo 1234",
  city: "Córdoba, Argentina",
  /**
   * Horarios como datos (no como texto): de acá salen la lista que se muestra y el indicador
   * "Abierto ahora" / "Cerrado" (`src/lib/store-hours.ts`). Cada día de la semana (0–6) va en un solo grupo.
   */
  hours: [
    {
      label: "Lunes a viernes",
      days: [1, 2, 3, 4, 5],
      ranges: [
        { start: "09:00", end: "13:00" },
        { start: "16:00", end: "20:00" },
      ],
    },
    { label: "Sábados", days: [6], ranges: [{ start: "09:00", end: "13:00" }] },
    { label: "Domingos y feriados", days: [0], ranges: [] },
  ],
  /**
   * Feriados y otros días en que el local no abre aunque el horario semanal diga que sí, como
   * fechas `AAAA-MM-DD`. El indicador "Abierto ahora" no sabe de feriados: hay que cargarlos acá.
   * Ejemplo: completar con los feriados del año.
   */
  closedDates: ["2026-12-25", "2027-01-01"],
  email: "hola@entrehilos.example",
  /** Mapa de ejemplo centrado en la ciudad: cambiar por la ubicación real del local. */
  mapsEmbedUrl: "https://www.google.com/maps?q=C%C3%B3rdoba%2C%20Argentina&output=embed",
} as const;

/** Con este stock o menos (y más de 0) las tarjetas del catálogo muestran "Últimas unidades". */
export const LOW_STOCK_THRESHOLD = 5;

/** Teléfono del local para WhatsApp, con código de país y sin "+" ni espacios. */
export const WHATSAPP_PHONE = "5493516104002";

export const WHATSAPP_URL = `https://api.whatsapp.com/send/?phone=${WHATSAPP_PHONE}`;

/**
 * Datos del local que se muestran en `/nosotros` y en el footer.
 *
 * ⚠️ DATOS FICTICIOS: son de ejemplo para poder armar y probar la pantalla. Hay que reemplazarlos
 * por los reales de la mercería (dirección, horarios, mapa e email) antes de usar el sitio de verdad.
 */
export const STORE_INFO = {
  address: "Av. Ejemplo 1234",
  city: "Córdoba, Argentina",
  hours: [
    { days: "Lunes a viernes", time: "9:00 a 13:00 y de 16:00 a 20:00" },
    { days: "Sábados", time: "9:00 a 13:00" },
    { days: "Domingos y feriados", time: "Cerrado" },
  ],
  email: "hola@entrehilos.example",
  /** Mapa de ejemplo centrado en la ciudad: cambiar por la ubicación real del local. */
  mapsEmbedUrl: "https://www.google.com/maps?q=C%C3%B3rdoba%2C%20Argentina&output=embed",
} as const;

/** Con este stock o menos (y más de 0) las tarjetas del catálogo muestran "Últimas unidades". */
export const LOW_STOCK_THRESHOLD = 5;

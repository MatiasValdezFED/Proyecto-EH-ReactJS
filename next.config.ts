import type { NextConfig } from "next";

// Las imágenes de los productos son locales (`public/images/products/`), así que no hace falta
// `images.remotePatterns`. `qualities` lista las calidades que se pueden pedir (Next 16 solo
// acepta las declaradas): 75 es la de siempre y 50 la usa la portada del héroe, una foto desenfocada
// bajo un velo oscuro en la que la compresión no se nota.
const nextConfig: NextConfig = {
  images: { qualities: [50, 75] },
  // El panel (EH-67) no se indexa ni se guarda en cachés. Además del `<meta robots>` y de robots.txt,
  // el encabezado cubre cualquier respuesta (también redirecciones y errores).
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;

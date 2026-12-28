import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security-headers";

// Las imágenes del seed son locales (`public/images/products/`); las que sube la administradora
// (EH-69) viven en Vercel Blob público, por eso `remotePatterns` habilita solo ese host y la carpeta
// `products/`. `qualities` lista las calidades que se pueden pedir (Next 16 solo
// acepta las declaradas): 75 es la de siempre y 50 la usa la portada del héroe, una foto desenfocada
// bajo un velo oscuro en la que la compresión no se nota.
const nextConfig: NextConfig = {
  images: {
    qualities: [50, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/products/**",
      },
      // Foto de perfil de quien ingresa con Google (EH-66): solo se muestra en el menú de cuenta.
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/a/**" },
    ],
  },
  // El panel (EH-67) no se indexa ni se guarda en cachés. Además del `<meta robots>` y de robots.txt,
  // el encabezado cubre cualquier respuesta (también redirecciones y errores).
  async headers() {
    return [
      // Encabezados de seguridad de todo el sitio (EH-77): CSP, anti-clickjacking, nosniff, etc.
      {
        source: "/:path*",
        headers: buildSecurityHeaders({
          isDev: process.env.NODE_ENV === "development",
          isPreview: process.env.VERCEL_ENV === "preview",
        }),
      },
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

import type { NextConfig } from "next";

// Las imágenes de los productos son locales (`public/images/products/`), así que no hace falta
// `images.remotePatterns`. `qualities` lista las calidades que se pueden pedir (Next 16 solo
// acepta las declaradas): 75 es la de siempre y 50 la usa la portada del héroe, una foto desenfocada
// bajo un velo oscuro en la que la compresión no se nota.
const nextConfig: NextConfig = {
  images: { qualities: [50, 75] },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        // Imágenes de los productos (migradas de Firebase Storage, ver src/db/seed/products.json).
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: "/v0/b/entre-hilos-ecommerce.appspot.com/o/**",
      },
    ],
  },
};

export default nextConfig;

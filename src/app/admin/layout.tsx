import type { Metadata } from "next";

// Todo el panel, login incluido, queda fuera de los buscadores (EH-67). La protección con sesión no
// va acá sino en `(panel)/layout.tsx`: el login vive en esta misma carpeta y no puede exigir sesión.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

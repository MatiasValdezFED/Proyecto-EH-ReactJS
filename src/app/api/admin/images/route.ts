import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireAdmin } from "@/lib/session";
import { IMAGE_ERRORS, MAX_IMAGE_BYTES, mimeFromPathname } from "@/lib/images/validation";

/**
 * Emite el permiso para subir una foto directo a Vercel Blob (EH-69). Una foto de celular supera el
 * límite de 1 MB de una Server Action, por eso el archivo no pasa por acá: el navegador lo manda al
 * almacenamiento con un permiso de un solo uso que **solo** se entrega a la administradora, para un
 * nombre `products/<uuid>.<ext>`, del tipo que indica la extensión y de hasta 5 MB.
 *
 * El contenido real (la firma del archivo) se revisa en el servidor con `verifyUploadedImage`, antes
 * de guardar la URL en un producto.
 */
export async function POST(request: Request) {
  await requireAdmin();

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: IMAGE_ERRORS.pathname }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const type = mimeFromPathname(pathname);
        if (!type) throw new Error(IMAGE_ERRORS.pathname);
        return {
          allowedContentTypes: [type],
          maximumSizeInBytes: MAX_IMAGE_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: IMAGE_ERRORS.pathname }, { status: 400 });
  }
}

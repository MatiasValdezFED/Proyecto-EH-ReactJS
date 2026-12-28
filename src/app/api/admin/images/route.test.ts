import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_IMAGE_BYTES } from "@/lib/images/validation";

const requireAdmin = vi.fn();
const handleUpload = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@vercel/blob/client", () => ({
  handleUpload: (...args: unknown[]) => handleUpload(...args),
}));

import { POST } from "./route";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const tokenBody = (pathname: string) => ({
  type: "blob.generate-client-token",
  payload: { pathname, multipart: false, clientPayload: null },
});
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/admin/images", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

/** Simula a `handleUpload`: llama a `onBeforeGenerateToken` como lo haría el SDK. */
const simulateHandleUpload = () =>
  handleUpload.mockImplementation(async ({ body, onBeforeGenerateToken }) => {
    const options = await onBeforeGenerateToken(body.payload.pathname, null, false);
    return { type: "blob.generate-client-token", clientToken: "token", options };
  });

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  simulateHandleUpload();
});

describe("POST /api/admin/images", () => {
  it("rechaza un pedido que viene de otro sitio, sin emitir ningún permiso (EH-77)", async () => {
    const response = await POST(
      new Request("https://entrehilos.example/api/admin/images", {
        method: "POST",
        headers: { origin: "https://malo.example", host: "entrehilos.example" },
        body: JSON.stringify(tokenBody("products/" + ID + ".png")),
      }),
    );
    expect(response.status).toBe(403);
    expect(handleUpload).not.toHaveBeenCalled();
  });

  it("verifica la sesión antes que el origen: un cliente sigue recibiendo 404 (EH-77)", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(
      POST(
        new Request("https://entrehilos.example/api/admin/images", {
          method: "POST",
          headers: { origin: "https://malo.example", host: "entrehilos.example" },
          body: "{}",
        }),
      ),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("rechaza a un no-admin sin emitir ningún permiso", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(post(tokenBody(`products/${ID}.png`))).rejects.toThrow();
    expect(handleUpload).not.toHaveBeenCalled();
  });

  it("emite un permiso limitado al tipo de la extensión y a 5 MB", async () => {
    const response = await post(tokenBody(`products/${ID}.webp`));
    expect(response.status).toBe(200);
    const { options } = await response.json();
    expect(options).toEqual({
      allowedContentTypes: ["image/webp"],
      maximumSizeInBytes: MAX_IMAGE_BYTES,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  });

  it("no emite permiso para nombres que no generamos nosotros", async () => {
    for (const pathname of ["products/foto.png", `uploads/${ID}.png`, `products/${ID}.exe`]) {
      const response = await post(tokenBody(pathname));
      expect(response.status, pathname).toBe(400);
    }
  });

  it("responde 400 si el cuerpo no es JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/admin/images", { method: "POST", body: "no es json" }),
    );
    expect(response.status).toBe(400);
    expect(handleUpload).not.toHaveBeenCalled();
  });
});

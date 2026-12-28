import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Matriz de autorización del panel (EH-77): cada página, layout, Server Action y Route Handler de
 * `/admin` (y de `/api/admin`) se ejecuta de verdad con tres actores (anónimo, cliente y
 * administradora) y se comprueba el resultado esperado:
 *
 *   - anónimo  → redirige a `/admin/login`
 *   - cliente  → 404 (no se revela que el panel existe)
 *   - admin    → pasa la verificación
 *
 * Se usa el `requireAdmin()` real (con la sesión simulada en `auth.api.getSession`), no uno falso, así
 * que el test falla si alguien lo quita de un punto de entrada. Para los actores sin permiso, además,
 * se comprueba que **no se tocó nada**: ni la base, ni el almacenamiento, ni la caché, ni los datos
 * del panel. Y un último bloque recorre el disco: si se agrega una página, acción o ruta sin sumarla
 * a la matriz, falla.
 */

type Actor = "anonymous" | "customer" | "no-role" | "admin";

const state = vi.hoisted(() => ({
  actor: "anonymous" as "anonymous" | "customer" | "no-role" | "admin",
  dbTouches: 0,
  blobCalls: 0,
}));

vi.mock("server-only", () => ({}));

const sessions: Record<Actor, unknown> = {
  anonymous: null,
  customer: { session: { id: "s" }, user: { id: "u", name: "Ana", role: "customer" } },
  "no-role": { session: { id: "s" }, user: { id: "u", name: "Ana", role: undefined } },
  admin: { session: { id: "s" }, user: { id: "a", name: "Dueña", role: "admin" } },
};
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => sessions[state.actor] } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
// Igual que Next: `redirect` y `notFound` cortan el render lanzando una excepción.
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

// Cualquier acceso a la base se cuenta. `then` se deja indefinido para que `await` no se cuelgue.
vi.mock("@/db", () => {
  const touch = (): unknown =>
    new Proxy(function () {}, {
      get: (_target, prop) => {
        if (prop === "then") return undefined;
        state.dbTouches++;
        return touch();
      },
      apply: () => {
        state.dbTouches++;
        return touch();
      },
    });
  return { db: touch(), dbPool: touch() };
});

vi.mock("@vercel/blob", () => ({
  del: async () => void state.blobCalls++,
  head: async () => void state.blobCalls++,
}));
const handleUpload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
  handleUpload: (...args: unknown[]) => handleUpload(...args),
}));

// Datos del panel: sin `requireAdmin()` propio, para comprobar la verificación de la página misma.
const panelData = vi.hoisted(() => ({
  getAdminSummary: vi.fn(),
  getAdminProductsPage: vi.fn(),
  getAdminProductById: vi.fn(),
  getAdminProducts: vi.fn(),
}));
vi.mock("@/lib/admin-products", () => panelData);

const PRODUCT = {
  id: "p1",
  title: "Lana",
  description: "",
  priceCents: 100,
  stock: 1,
  imageUrl: "/images/products/fallback.svg",
  category: "lanas",
  published: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  state.dbTouches = 0;
  state.blobCalls = 0;
  panelData.getAdminSummary.mockResolvedValue({
    total: 0,
    published: 0,
    hidden: 0,
    outOfStock: 0,
    lowStock: 0,
  });
  panelData.getAdminProductsPage.mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    pageCount: 1,
  });
  panelData.getAdminProductById.mockResolvedValue(PRODUCT);
  panelData.getAdminProducts.mockResolvedValue([PRODUCT]);
});

type Entry = {
  /** Archivo, relativo a `src/app`. */
  file: string;
  /** Nombre de lo que se prueba dentro del archivo. */
  name: string;
  /** Lo ejecuta tal cual lo llamaría Next. Para `admin`, con datos que no escriben nada. */
  run: () => Promise<unknown>;
};

const ADMIN_LOGIN = "NEXT_REDIRECT:/admin/login";
const NOT_FOUND = "NEXT_NOT_FOUND";

const page = (file: string, load: () => Promise<Record<string, unknown>>, args: unknown[] = []) => [
  {
    file,
    name: "default",
    run: async () => ((await load()).default as (...a: unknown[]) => Promise<unknown>)(...args),
  },
  {
    file,
    name: "generateMetadata",
    run: async () => (await load()).generateMetadata,
  },
];

const entries: Entry[] = [
  {
    file: "admin/(panel)/layout.tsx",
    name: "default",
    run: async () =>
      (await import("./(panel)/layout")).default({ children: null }) as Promise<unknown>,
  },
  ...page("admin/(panel)/page.tsx", () => import("./(panel)/page")),
  ...page("admin/(panel)/cuenta/page.tsx", () => import("./(panel)/cuenta/page")),
  ...page("admin/(panel)/productos/page.tsx", () => import("./(panel)/productos/page"), [
    { searchParams: Promise.resolve({}) },
  ]),
  ...page("admin/(panel)/productos/nuevo/page.tsx", () => import("./(panel)/productos/nuevo/page")),
  ...page(
    "admin/(panel)/productos/[id]/editar/page.tsx",
    () => import("./(panel)/productos/[id]/editar/page"),
    [{ params: Promise.resolve({ id: "p1" }) }],
  ),
  // Server Actions. Con la administradora se llaman con datos inválidos: tienen que cortar en la
  // validación, antes de tocar nada.
  ...["adjustStock", "setProductPublished", "deleteProduct"].map((name) => ({
    file: "admin/(panel)/productos/actions.ts",
    name,
    run: async () =>
      ((await import("./(panel)/productos/actions")) as Record<string, (i: unknown) => unknown>)[
        name
      ](null) as Promise<unknown>,
  })),
  {
    file: "admin/(panel)/productos/nuevo/actions.ts",
    name: "createProduct",
    run: async () => (await import("./(panel)/productos/nuevo/actions")).createProduct(null),
  },
  {
    file: "admin/(panel)/productos/[id]/editar/actions.ts",
    name: "updateProduct",
    run: async () => (await import("./(panel)/productos/[id]/editar/actions")).updateProduct(null),
  },
  {
    file: "api/admin/images/route.ts",
    name: "POST",
    run: async () =>
      (await import("../api/admin/images/route")).POST(
        new Request("http://localhost/api/admin/images", { method: "POST", body: "no es json" }),
      ),
  },
] as Entry[];

/** `generateMetadata` de una página: es una función aparte que Next ejecuta por su cuenta. */
const metadataEntries = entries.filter((entry) => entry.name === "generateMetadata");
const callable = entries.filter((entry) => entry.name !== "generateMetadata");

describe("matriz de autorización del panel (EH-77)", () => {
  describe.each(callable.map((entry) => [`${entry.file} · ${entry.name}`, entry] as const))(
    "%s",
    (_label, entry) => {
      it("anónimo: redirige al login y no toca nada", async () => {
        state.actor = "anonymous";
        await expect(entry.run()).rejects.toThrow(ADMIN_LOGIN);
        expectUntouched();
      });

      it.each(["customer", "no-role"] as const)(
        "%s: responde 404 y no toca nada",
        async (actor) => {
          state.actor = actor;
          await expect(entry.run()).rejects.toThrow(NOT_FOUND);
          expectUntouched();
        },
      );

      it("administradora: pasa la verificación", async () => {
        state.actor = "admin";
        // No tira ni el redirect al login ni el 404; el resultado depende de cada punto de entrada.
        const outcome = await entry.run().then(
          () => "ok",
          (error: Error) => error.message,
        );
        expect(outcome).not.toBe(ADMIN_LOGIN);
        expect(outcome).not.toBe(NOT_FOUND);
      });
    },
  );

  // `generateMetadata` va aparte: es una función que Next llama aunque el layout responda 404, y un
  // título distinto para el panel delataría que existe.
  describe.each(metadataEntries.map((entry) => [entry.file, entry] as const))(
    "%s · generateMetadata",
    (_label, entry) => {
      const metadata = async () => (await entry.run()) as (() => Promise<unknown>) | undefined;

      it("existe y exige sesión de administradora", async () => {
        const fn = await metadata();
        expect(typeof fn).toBe("function");
        state.actor = "anonymous";
        await expect(fn!()).rejects.toThrow(ADMIN_LOGIN);
        state.actor = "customer";
        await expect(fn!()).rejects.toThrow(NOT_FOUND);
        state.actor = "admin";
        await expect(fn!()).resolves.toHaveProperty("title");
      });
    },
  );

  describe("subida de imágenes: ni anónimos ni clientes reciben un permiso", () => {
    it.each(["anonymous", "customer"] as const)("%s: no se llama a handleUpload", async (actor) => {
      state.actor = actor;
      const { POST } = await import("../api/admin/images/route");
      const request = new Request("http://localhost/api/admin/images", {
        method: "POST",
        body: JSON.stringify({
          type: "blob.generate-client-token",
          payload: { pathname: "products/a.png", multipart: false, clientPayload: null },
        }),
      });
      await expect(POST(request)).rejects.toThrow(actor === "anonymous" ? ADMIN_LOGIN : NOT_FOUND);
      expect(handleUpload).not.toHaveBeenCalled();
    });
  });
});

function expectUntouched() {
  expect(state.dbTouches, "tocó la base").toBe(0);
  expect(state.blobCalls, "tocó el almacenamiento").toBe(0);
  expect(revalidatePath, "refrescó la caché").not.toHaveBeenCalled();
  expect(handleUpload, "emitió un permiso de subida").not.toHaveBeenCalled();
  for (const [name, spy] of Object.entries(panelData)) {
    expect(spy, `leyó datos del panel (${name})`).not.toHaveBeenCalled();
  }
}

// ---------------------------------------------------------------------------------------------
// Cobertura: nada del panel queda fuera de la matriz.
// ---------------------------------------------------------------------------------------------

const APP_DIR = join(__dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(item.name) && !/\.test\./.test(item.name) ? [path] : [];
  });
}

const rel = (file: string) => relative(APP_DIR, file).split(sep).join("/");

/**
 * Archivos del panel que **no** exigen administradora, cada uno con su motivo. Agregar uno acá es
 * una decisión consciente que se ve en la revisión.
 */
const PUBLIC_BY_DESIGN: Record<string, string> = {
  "admin/layout.tsx": "Envuelve también el login: solo pone el estilo y el `<meta robots>`.",
  "admin/loading.tsx": "Esqueleto de carga, sin datos.",
  "admin/login/page.tsx": "Es la pantalla de ingreso: tiene que poder verla quien no tiene sesión.",
  "admin/(panel)/loading.tsx": "Esqueleto de carga, sin datos.",
  "admin/(panel)/error.tsx": "Pantalla de error, sin datos.",
  "admin/(panel)/productos/loading.tsx": "Esqueleto de carga, sin datos.",
  "api/auth/[...all]/route.ts":
    "Better Auth: ingreso, cierre de sesión y cambio de contraseña. Cada endpoint valida por su cuenta.",
};

describe("cobertura de la matriz (EH-77)", () => {
  const covered = new Set(entries.map((entry) => entry.file));
  const files = [...sourceFiles(join(APP_DIR, "admin")), ...sourceFiles(join(APP_DIR, "api"))]
    .map(rel)
    .filter(
      (file) =>
        file.startsWith("admin/") || file.startsWith("api/admin/") || file.startsWith("api/auth/"),
    );

  it("cada página, layout, acción y ruta del panel está en la matriz o declarada pública con motivo", () => {
    const missing = files.filter((file) => !covered.has(file) && !(file in PUBLIC_BY_DESIGN));
    expect(missing, "Sumá estos archivos a la matriz (o a PUBLIC_BY_DESIGN con su motivo)").toEqual(
      [],
    );
  });

  it("la lista de excepciones no tiene archivos que ya no existen", () => {
    expect(Object.keys(PUBLIC_BY_DESIGN).filter((file) => !files.includes(file))).toEqual([]);
  });

  it("cada función exportada de un archivo de acciones está en la matriz", async () => {
    const actionFiles = files.filter(
      (file) =>
        /(^|\/)actions\.ts$/.test(file) ||
        /^["']use server["']/m.test(readFileSync(join(APP_DIR, file), "utf8")),
    );
    expect(actionFiles.length).toBeGreaterThan(0);

    for (const file of actionFiles) {
      const exported = Object.entries(
        (await import(/* @vite-ignore */ join(APP_DIR, file))) as Record<string, unknown>,
      )
        .filter(([, value]) => typeof value === "function")
        .map(([name]) => name);
      const inMatrix = entries.filter((entry) => entry.file === file).map((entry) => entry.name);
      expect(inMatrix.sort(), `acciones de ${file}`).toEqual(exported.sort());
    }
  });

  it("cada Route Handler del panel exporta solo los métodos que están en la matriz", async () => {
    const routes = files.filter(
      (file) => /(^|\/)route\.ts$/.test(file) && file.startsWith("api/admin/"),
    );
    expect(routes.length).toBeGreaterThan(0);
    for (const file of routes) {
      const methods = Object.keys(await import(/* @vite-ignore */ join(APP_DIR, file))).filter(
        (key) => /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(key),
      );
      const inMatrix = entries.filter((entry) => entry.file === file).map((entry) => entry.name);
      expect(inMatrix.sort(), `métodos de ${file}`).toEqual(methods.sort());
    }
  });

  it("cada página del panel tiene su generateMetadata en la matriz", () => {
    const pages = files.filter((file) => /^admin\/\(panel\)\/.*page\.tsx$/.test(file));
    for (const file of pages) {
      expect(
        entries.some((entry) => entry.file === file && entry.name === "generateMetadata"),
        `generateMetadata de ${file}`,
      ).toBe(true);
    }
  });
});

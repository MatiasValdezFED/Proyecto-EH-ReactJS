@AGENTS.md

# Entre Hilos · convenciones para agentes de IA

## Qué es el proyecto

Tienda online de **Entre Hilos**, una mercería familiar: catálogo por categoría, detalle de producto, carrito y checkout que guarda la orden. Next.js (App Router) + Postgres en Neon (Drizzle) + Vercel. El trabajo se gestiona en Jira, proyecto `EH`: https://matiasvaldez33.atlassian.net/browse/EH. Todo el texto de cara al usuario, los comentarios y los commits van **en español**.

## Comandos

| Comando               | Qué hace                                          |
| --------------------- | ------------------------------------------------- |
| `npm run dev`         | Servidor de desarrollo en http://localhost:3000   |
| `npm run build`       | Build de producción                               |
| `npm run lint`        | ESLint                                            |
| `npm run typecheck`   | `tsc --noEmit`                                    |
| `npm run format`      | Prettier (`format:check` solo revisa)             |
| `npm test`            | Vitest (`test:watch` queda escuchando)            |
| `npm run db:generate` | Genera una migración desde `src/db/schema.ts`     |
| `npm run db:migrate`  | Aplica las migraciones de `drizzle/`              |
| `npm run db:seed`     | Upsert idempotente de `src/db/seed/products.json` |
| `npm run db:studio`   | Drizzle Studio                                    |

En PowerShell de Windows, `npm` puede fallar por la política de ejecución de scripts: usar `npm.cmd run <script>`.

## Estructura

- `src/app/`: rutas (App Router), layout raíz y `globals.css`. Las Server Actions van junto a su ruta (`checkout/actions.ts`).
- `src/components/<dominio>/`: componentes por dominio (`layout`, `home`, `products`, `cart`, `checkout`, `admin`), base de diseño (`ui`) y animación (`motion`).
- `src/lib/`: lógica pura y acceso a datos (`products.ts`, `orders.ts`, `categories.ts`, `format.ts`, `validation/`).
- `src/db/`: esquema de Drizzle (`schema.ts`), cliente (`index.ts`) y seed (`seed/products.json`).
- `drizzle/`: migraciones SQL generadas. `scripts/`: seed. `public/`: logo, video e imágenes de productos.
- Alias `@/` apunta a `src/`. Los tests viven junto al código (`foo.ts` → `foo.test.ts`).

## Reglas

- **Server Components por defecto.** `"use client"` solo cuando haga falta estado, efectos o eventos.
- **`src/db` solo se importa desde código de servidor** (usa `server-only`). Los componentes de cliente reciben los datos por props o usan Server Actions.
- **Toda entrada de usuario se valida con Zod en el servidor**, aunque ya se valide en el cliente. El servidor recalcula precios y total con los datos de la base; nunca confía en los del cliente.
- **El dinero son centavos enteros** (`priceCents`, `totalCents`). Se formatea solo al mostrarlo, con `formatPrice` de `src/lib/format.ts`.
- **Las categorías salen de `src/lib/categories.ts`** (`CATEGORY_SLUGS`, `CATEGORIES`, `isCategorySlug`), nunca de strings sueltos. Agregar una categoría implica una migración del enum `category`.
- **Panel de administración (`/admin`):** el layout `src/app/admin/(panel)/layout.tsx` llama a `requireAdmin()`, pero **no alcanza**: Next no lo vuelve a ejecutar en cada navegación y no cubre las Server Actions ni las consultas a la base. **Cada `page.tsx`, cada Server Action, cada Route Handler y cada función de `src/lib` que lea o escriba datos del panel debe llamar a `requireAdmin()` por su cuenta** (Next renderiza el layout y la página en paralelo: sin eso, el contenido de la página viaja en la respuesta aunque el layout redirija; un test falla si una página del panel no lo hace), antes de tocar la base y sin confiar en nada que mande el cliente (ej. `getAdminProducts`). El proxy (`src/proxy.ts`) solo mira que exista la cookie de sesión: es una redirección optimista, nunca una verificación. Toda página nueva del panel va dentro de `src/app/admin/(panel)/`, nunca afuera (queda sin sesión); `/admin/login` es la única excepción. Las páginas del panel **no definen `metadata` estática** (Next la resuelve aunque el layout responda 404 y el título delataría el panel a un cliente logueado): si necesitan título, usar `generateMetadata` que llame a `requireAdmin()` antes. Límite conocido: a un cliente logueado el panel le responde con la página 404 del sitio pero con status 200, porque `loading.tsx` ya empezó a transmitir la respuesta (igual que EH-59); sin base en el proxy no se puede cambiar. Toda página, layout, Server Action o Route Handler nuevo del panel (o de `/api/admin`) se suma a la matriz de `src/app/admin/authorization-matrix.test.ts`: un test recorre el disco y falla si falta (EH-77). Los Route Handlers además comprueban el origen con `isSameOriginRequest`. No enlazar al panel desde la tienda pública. La tienda (encabezado, carrito, footer, WhatsApp) se oculta con el marcador `data-admin-screen` de la pantalla del panel, no por la ruta (así la 404 de un cliente en `/admin` no lo delata): toda pantalla del panel va dentro de `AdminShell`, que ya lo lleva.
- **Imágenes de productos:** locales en `public/images/products/` y se muestran con `ProductImage`, que cae a `fallback.svg` si falla. Si cambia una `imageUrl` del seed, hay que volver a correr `db:seed` en `dev` y en producción.
- **Cambios de esquema:** editar `src/db/schema.ts`, correr `db:generate` y commitear la migración; no editar migraciones ya aplicadas.
- **Secretos:** nunca commitear `.env.local` ni connection strings. Las variables nuevas se documentan en `.env.example`. Las variables ya definidas en el entorno pisan a `.env.local` (así se apunta el seed a producción: `DATABASE_URL=<prod> npm run db:seed`); limpiarlas al terminar.
- **Estilo:** Prettier (comillas dobles, `;`, ancho 100) y las reglas de ESLint del repo. No dejar `console.log`.
- **Next.js 16:** tiene cambios respecto de versiones anteriores; ante la duda leer `node_modules/next/dist/docs/` antes de escribir código (ver `AGENTS.md`).

## Tests

- Vitest + Testing Library (`jsdom`). Cada funcionalidad nueva trae sus tests; un **bug** (label `bug`) siempre se entrega con un **test de regresión** que falle sin el arreglo.
- Para probar una página de servidor se mockea el acceso a datos (`vi.mock("@/lib/products", ...)`) y `next/navigation`; los tests no tocan la base.

## Flujo de trabajo con Jira

1. Leer el ticket completo (contexto, pasos y criterios de aceptación). Si tiene la etiqueta `requiere-humano`, hay una decisión o acción de una persona: consultarla antes de implementar.
2. Rama `EH-<n>-descripcion-corta` creada desde `main` actualizado.
3. Commits: `EH-<n> Verbo en presente y descripción` (ej. `EH-41 Reemplaza las imágenes de productos de Firebase por ilustraciones locales`).
4. Pull request con título `EH-<n>: ...` y, en la descripción, los criterios de aceptación del ticket marcados, qué se probó y lo que quede pendiente (por ejemplo, correr un seed en producción).
5. Un ticket se pasa a **Finalizado** solo cuando el usuario lo pide o los criterios están cumplidos; no cerrar tareas que dependan de una acción manual sin avisar.

## Antes de dar una tarea por terminada

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Más `npm run format:check`. Si el cambio se ve en el navegador, recorrerlo con `npm run dev`. Una tarea está terminada cuando se cumplen sus criterios de aceptación, los checks están en verde y el README está actualizado si cambió algo visible.

## Acciones que requieren confirmación

Correr el seed o migraciones contra producción, borrar datos, mergear PRs y cualquier acción en servicios externos (Vercel, Neon, Firebase) las hace la persona dueña del proyecto o se confirman antes.

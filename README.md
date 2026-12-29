# Entre Hilos · Ecommerce en React JS

[![CI](https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS/actions/workflows/ci.yml/badge.svg)](https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS/actions/workflows/ci.yml)

Tienda online para **Entre Hilos**, una mercería familiar. Permite recorrer el catálogo por categoría, ver el detalle de cada producto, armar un carrito y enviar la orden de compra, que queda guardada en una base de datos Postgres (Neon).

> **Estado:** la app corre sobre **Next.js + Postgres (Neon) + Vercel**. El plan y las tareas están en Jira (ver [Gestión del proyecto](#gestión-del-proyecto-en-jira)); el origen del proyecto, en la [Historia](#historia).

## Demo

Versión publicada en Vercel: **https://entre-hilos-mocha.vercel.app/**

Cada push a `main` se publica en producción y cada pull request genera un Preview Deployment con su propia URL.

![Recorrido de compra: catálogo, detalle de producto, carrito y checkout](docs/recorrido-de-compra.png)

_Recorrido de compra: catálogo, detalle de producto, carrito y checkout (capturas de la demo publicada). El diseño anterior y el actual, lado a lado, están en [`docs/rediseno/capturas-eh-57/`](docs/rediseno/capturas-eh-57/)._

### Hola! gracias por ver mi proyecto!

La motivación principal de este trabajo fue crear una tienda ecommerce para el negocio de mi mamá y poder darle una mano, potenciando sus ventas. Utilicé una paleta de colores acorde a su logo, de tonos vivos acorde al ambiente del local. La funcionalidad en general la pensé de forma sencilla, para que el usuario se lleve una experiencia rápida de compra.

## Funcionalidades

- **Home:** héroe con titular y botón "Ver catálogo" sobre una foto de lanas (el video de fondo aparece después de la carga y no se carga con movimiento reducido), tarjetas de las 7 categorías, **productos destacados** (los 4 más recientes con stock), "Cómo comprar" en 3 pasos (elegir, armar el pedido, enviarlo por WhatsApp) y debajo el catálogo completo. Con una búsqueda activa (`/?q=...`) se muestran solo los resultados.
- **Catálogo** con todos los productos y filtro por categoría (chips que conservan la búsqueda y el orden, con scroll horizontal en mobile): Hilos, Tejidos, Cierres, Elásticos, Lanas, Lencería y Tinturas. Cada tarjeta muestra la insignia "Últimas unidades" (5 o menos) o "Sin stock", y un botón "Agregar" de 1 unidad que abre el mini-carrito. Hay contador de resultados ("12 productos"), esqueletos de carga que no mueven la página y un estado vacío con acciones.
- **Búsqueda y orden** del catálogo por nombre y precio. El estado vive en la URL (`/?q=lana&sort=price-asc`, también dentro de una categoría) y el formulario funciona sin JavaScript.
- **Pedido por WhatsApp:** al terminar la compra se muestra el resumen de la orden y un botón que abre WhatsApp con el pedido ya escrito (sin email ni teléfono del cliente).
- **Detalle de producto:** migas de pan (Inicio › Categoría › Producto), imagen grande con zoom (al pasar el mouse o al tocar; sin zoom con movimiento reducido), precio, indicador de stock ("Disponible", "Últimas unidades" o "Sin stock", igual que en las tarjetas), contador para elegir la cantidad sin superar el stock y botón que confirma con "¡Agregado!" y abre el mini-carrito. En escritorio el bloque de compra acompaña al hacer scroll; en celular una barra fija abajo muestra el precio y "Agregar" (sin tapar el botón de WhatsApp ni el footer). Debajo, "También te puede interesar" con hasta 4 productos de la misma categoría.
- **Mini-carrito lateral:** al agregar un producto (y al tocar el ícono del carrito) se abre un panel con los ítems, miniatura, botones − y + (sin superar el stock), eliminar, subtotal por producto y total, con "Finalizar compra" y "Ver carrito"; sin productos ofrece volver al catálogo. Es un diálogo modal: foco atrapado y devuelto al botón que lo abrió, cierre con Esc o tocando el fondo, y la página de atrás no se desplaza. Seguir comprando es cerrarlo.
- **Carrito** con tarjetas por producto (subtotal, precio por unidad, cambio de cantidades con los botones − y + sin superar el stock), resumen con el total siempre a la vista en escritorio, eliminación con una salida animada y opción de vaciarlo. Los productos aparecen con una entrada suave; con movimiento reducido no hay animaciones. El ícono de la barra de navegación muestra la cantidad de unidades. El carrito se guarda en el navegador (`localStorage`, clave `entre-hilos:cart:v1`): sobrevive a recargar la página, se sincroniza entre pestañas y queda vacío después de una compra. Al abrir el carrito, el mini-carrito o el checkout se compara con la base: se quitan los productos ocultos, eliminados o sin stock, se actualizan los precios, se recortan las cantidades y se avisa qué cambió (si la consulta falla, queda como está y el servidor valida igual al comprar).
- **Checkout** en dos columnas (formulario y resumen fijo; en celular el resumen va arriba y se pliega), con validación de campos obligatorios (teléfono y email), formato de email y confirmación del email. Cada campo muestra su error o un tilde de "correcto" al salir de él y se actualiza mientras se escribe; el botón dice "Enviando..." mientras se guarda la orden. Al enviar, la orden se guarda en la base de datos y la **confirmación** muestra un tilde animado, su número destacado y el botón de WhatsApp como acción principal.
- **Diseño responsive (mobile first):** sin scroll horizontal desde 360 px. El encabezado queda fijo y se compacta al hacer scroll; por debajo de 1024 px las categorías pasan a un panel lateral (el buscador y el carrito siempre quedan visibles), el catálogo pasa de 1 columna (< 576 px) a 2 (< 992 px), 3 y 4 en escritorio, el detalle apila imagen y datos en celular, y los botones del carrito y el checkout ocupan todo el ancho. Los campos de formulario usan 16 px para evitar el zoom automático de iOS.
- **SEO y vista previa al compartir:** cada página tiene su `<title>` (`Lanas | Entre Hilos`), descripción y Open Graph en español (`es_AR`). Incluye favicon, imagen de vista previa de 1200×630 con el logo, `/sitemap.xml` (home, categorías y productos, leídos de la base) y `/robots.txt` (excluye `/cart` y `/checkout`). La vista previa de un producto usa su imagen si es PNG, JPG o WebP; con SVG usa la imagen de la marca, porque WhatsApp y LinkedIn no muestran SVG.
- **Nosotros, 404 y footer:** el footer tiene cuatro columnas (marca con botón de WhatsApp, categorías y Nosotros, contacto y horarios) con el indicador **"Abierto ahora" / "Cerrado"** (con la hora de cierre o de apertura), calculado en el navegador con el horario de `STORE_INFO` en hora de Argentina y los feriados cargados en `STORE_INFO.closedDates`. `/nosotros` es editorial: historia, las categorías, dirección, horarios con la marca de "Hoy", mapa de Google Maps y botón de WhatsApp; sus secciones aparecen al hacer scroll (sin movimiento reducido). La 404 tiene una ilustración de hilo y aguja que se dibuja sola (quieta con movimiento reducido) y enlaces a las categorías.
- **Botón flotante de WhatsApp** para contactar al local (más chico en celular, con espacio al final de la página para que no tape los botones).
- **Alertas** (Toastify) al borrar o vaciar el carrito y cuando se pide más que el stock (agregar un producto abre el mini-carrito en lugar de mostrar un aviso), y un indicador de carga mientras se traen los productos.

Algunas lógicas de validación del checkout y el Loading fueron investigadas por fuera de las clases, en Internet y con ChatGPT.

## Diseño y animaciones

El rediseño (épica [EH-44](https://matiasvaldez33.atlassian.net/browse/EH-44)) cambió solo la capa visual y de interacción: no tocó el esquema de la base, `createOrder` ni las rutas. Todo está documentado en [`docs/rediseno/`](docs/rediseno/), empezando por el [sistema de diseño](docs/rediseno/sistema-de-diseno.md).

- **Tokens.** Colores, tipografía, espaciado, radios, sombras, movimiento y capas son variables CSS en [`src/styles/tokens.css`](src/styles/tokens.css). Ningún otro archivo CSS lleva colores hex ni medidas sueltas; si falta un valor, se agrega ahí. El tema es solo claro y mantiene el bordó del logo.
- **Componentes base** en [`src/components/ui/`](src/components/ui/), cada uno con su CSS Module y su test: `Button`, `IconButton`, `Badge`, `Card`, `Container`, `Drawer` (panel lateral modal), `ConfirmDialog` (confirmación modal accesible) y `Skeleton`. Los estilos de cada pantalla viven en CSS Modules junto a su componente.
- **Tipografía.** Fraunces para los títulos grandes e Inter para el texto, autoalojadas con `next/font` (sin pedidos a Google Fonts).
- **Reglas de movimiento.** Solo se animan `opacity` y `transform` (no mueven el layout, así que no suman CLS) y las duraciones y curvas salen de los tokens. Las apariciones al hacer scroll son `Reveal` y `Stagger` ([`src/components/motion/`](src/components/motion/)): CSS más un `IntersectionObserver`, 0,7 KB gzip, sin librería de animación.
- **`prefers-reduced-motion`.** Hay dos capas, ambas con tests: una regla global de CSS anula toda animación y transición, y los componentes de movimiento no ocultan nada ni crean observadores. Con movimiento reducido tampoco se carga el video del héroe ni hay zoom en la imagen del detalle.
- **Calidad medida.** Lighthouse móvil sobre la demo publicada: Accesibilidad y Buenas prácticas en 100 y CLS 0 en todas las pantallas; Rendimiento 100 en la home y 95–100 en el resto. Detalle y método en la [auditoría](docs/rediseno/auditoria.md#verificación-en-producción-eh-57-9-de-diciembre-de-2026).

## Tecnologías

| Uso                   | Herramienta                                                                                                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework             | [Next.js 16](https://nextjs.org/) (App Router) y [React 19](https://react.dev/)                                                                                                                          |
| Lenguaje              | [TypeScript](https://www.typescriptlang.org/)                                                                                                                                                            |
| Estilos y componentes | [Sistema de diseño propio](docs/rediseno/sistema-de-diseno.md): tokens CSS, CSS Modules y componentes base. Un reseteo propio (`src/styles/reset.css`) reemplaza a Bootstrap, que se retiró por completo |
| Tipografía            | [Fraunces](https://fonts.google.com/specimen/Fraunces) (títulos) e [Inter](https://fonts.google.com/specimen/Inter) (texto), autoalojadas con `next/font`                                                |
| Base de datos         | [Postgres en Neon](https://neon.tech/) con [Drizzle ORM](https://orm.drizzle.team/)                                                                                                                      |
| Validación            | [Zod](https://zod.dev/)                                                                                                                                                                                  |
| Alertas               | [Toastify](https://apvarun.github.io/toastify-js/)                                                                                                                                                       |
| Íconos                | [React-Icons](https://react-icons.github.io/react-icons/)                                                                                                                                                |
| Tests                 | [Vitest](https://vitest.dev/) y [Testing Library](https://testing-library.com/)                                                                                                                          |
| Publicación           | [Vercel](https://vercel.com/)                                                                                                                                                                            |

## Arquitectura

```mermaid
flowchart LR
    B["Navegador"] -->|"GET de páginas"| N["Next.js en Vercel<br/>Server Components"]
    B -->|"envío del checkout"| A["Server Action<br/>createOrder"]
    N -->|"lecturas: Drizzle + Neon HTTP"| D[("Postgres en Neon")]
    A -->|"transacción: Drizzle + Neon WebSocket"| D
    P["proxy.ts"] -.->|"404 antes del render"| B
```

- **Next.js (App Router).** Las páginas son Server Components que leen la base directamente, así que el navegador recibe HTML ya armado (bueno para SEO y para la vista previa al compartir un enlace). Solo lo que necesita estado en el navegador (carrito, barra de navegación, formulario del checkout) es componente de cliente.
- **Server Actions.** El checkout no tiene una API REST aparte: `createOrder` valida con Zod, recalcula precios y total con los datos de la base (nunca confía en los del cliente) y guarda la orden en una transacción que también descuenta el stock.
- **Postgres en Neon + Drizzle.** Un modelo relacional encaja con productos, órdenes e ítems, y las transacciones evitan vender stock que no hay. Neon escala a cero y se integra con Vercel; Drizzle da tipos de TypeScript desde el esquema y migraciones en SQL versionadas en `drizzle/`.
- **Carrito en `localStorage`.** No hay cuentas de usuario: el carrito vive en el navegador y la orden se guarda recién al confirmar la compra.
- **Vercel.** Despliegue automático desde GitHub, con un Preview Deployment por pull request.
- **Panel de administración (épica EH-60, todavía no implementado).** Decisiones tomadas en EH-61 (10 de diciembre de 2026):
  - **Autenticación: [Better Auth](https://www.better-auth.com/) autoalojado**, con el adaptador de Drizzle (`provider: "pg"`) sobre el cliente HTTP de Neon y sus tablas en `src/db/schema.ts` (migraciones propias, y los pedidos podrán referenciar al usuario). La dueña ingresa con **email y contraseña** y se crea con un script (no hay registro público de admin); los clientes ingresan con **Google** y siempre son `customer`. Descartadas: Auth.js (su versión 5 sigue en beta y su mantenimiento pasó al equipo de Better Auth) y Neon Managed Better Auth (tablas fuera de nuestras migraciones y personalización del plugin admin todavía en desarrollo).
  - **Imágenes: [Vercel Blob](https://vercel.com/docs/vercel-blob) público**, con subida directa desde el navegador mediante un permiso que solo emite el servidor para administradores: una foto de celular supera el límite de 1 MB de una Server Action. Plan Hobby: 1 GB de almacenamiento y 10 GB de transferencia por mes; al superarlos Blob queda bloqueado 30 días.

## Cómo correrlo localmente

Requisitos: [Node.js](https://nodejs.org/) 20 o superior, npm y una base Postgres en [Neon](https://neon.tech/) (alcanza con el plan gratuito).

```bash
git clone https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS.git
cd Proyecto-EH-ReactJS
npm install
cp .env.example .env.local   # y completar DATABASE_URL con tu connection string de Neon
npm run db:migrate           # crea las tablas
npm run db:seed              # carga los productos
npm run dev
```

Después abrí http://localhost:3000/ en el navegador.

`DATABASE_URL` es la única variable obligatoria para el catálogo y el checkout; la autenticación (ver más abajo) necesita además `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL`. `DATABASE_URL_UNPOOLED` (conexión directa, sin pooler) es opcional: si existe, `db:migrate` la usa y, si no, usa `DATABASE_URL`. `NEXT_PUBLIC_SITE_URL` (opcional) es la URL pública del sitio y arma los enlaces absolutos del sitemap, de robots y de la vista previa. Si falta, en Vercel se usa la URL de producción del proyecto y, en local, `http://localhost:3000`.

### Scripts

| Comando                   | Qué hace                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run dev`             | Levanta el servidor de desarrollo con recarga automática.                                             |
| `npm run build`           | Genera la versión de producción.                                                                      |
| `npm run start`           | Sirve la versión generada por `build`.                                                                |
| `npm run lint`            | Revisa el código con ESLint.                                                                          |
| `npm run typecheck`       | Revisa los tipos con TypeScript.                                                                      |
| `npm run format`          | Da formato al código con Prettier (`format:check` solo revisa).                                       |
| `npm test`                | Corre los tests con Vitest (`test:watch` queda escuchando).                                           |
| `npm run db:generate`     | Genera una migración de Drizzle a partir de `src/db/schema.ts`.                                       |
| `npm run db:migrate`      | Aplica las migraciones de `drizzle/` a la base.                                                       |
| `npm run db:studio`       | Abre Drizzle Studio para mirar la base.                                                               |
| `npm run db:seed`         | Carga los productos de `src/db/seed/products.json`.                                                   |
| `npm run db:create-admin` | Crea la cuenta de la administradora o le resetea la contraseña (ver [Autenticación](#autenticación)). |

### Integración continua

[GitHub Actions](.github/workflows/ci.yml) corre en cada pull request y en cada push a `main`: `lint`, `typecheck`, `format:check`, `test` y `build` (Node 22). El build usa un `DATABASE_URL` de mentira porque las páginas que leen la base son dinámicas y no la consultan al compilar. Para que nada se mergee sin pasar la CI, en GitHub: **Settings → Branches →** regla para `main` exigiendo el check `ci`.

## Estructura del proyecto

```
src/
├── app/            # Rutas (App Router), layout raíz y estilos globales
├── components/     # Componentes por dominio (layout, home, productos, carrito, checkout), ui (base del sistema de diseño) y motion (Reveal, Stagger)
├── db/             # Esquema de Drizzle, conexión y seed de productos
├── lib/            # Consultas, validación, formato, autenticación (auth.ts, session.ts) y utilidades
├── styles/         # tokens.css (colores, tipografía, espaciado, radios, sombras y movimiento) y reset.css (reseteo propio)
└── proxy.ts        # 404 antes del render (categorías y órdenes inválidas)
drizzle/            # Migraciones SQL
scripts/            # Seed de la base (db:seed) y alta de la administradora (db:create-admin)
public/             # Logo, video (1 MB, 720p) y portada del héroe e imágenes de productos
docs/               # Imágenes del README y documentos del rediseño (docs/rediseno: referencias, sistema de diseño, auditoría y capturas antes/después)
.github/workflows/  # Integración continua
```

### Rutas

| Ruta                           | Pantalla                                                                    |
| ------------------------------ | --------------------------------------------------------------------------- |
| `/`                            | Catálogo completo                                                           |
| `/category/[category]`         | Catálogo filtrado por categoría                                             |
| `/item/[id]`                   | Detalle de un producto                                                      |
| `/cart`                        | Carrito                                                                     |
| `/checkout`                    | Finalizar compra                                                            |
| `/checkout/success`            | Resumen de la orden y envío por WhatsApp                                    |
| `/nosotros`                    | Historia, dirección, horarios y mapa                                        |
| `/ingresar`                    | Ingreso de clientes con Google (opcional; se puede comprar sin cuenta)      |
| `/privacidad`                  | Política de privacidad: qué datos se guardan, para qué y cómo borrarlos     |
| `/sitemap.xml`                 | Sitemap (home, categorías y productos)                                      |
| `/robots.txt`                  | Reglas para buscadores                                                      |
| `/admin/login`                 | Ingreso de la administradora                                                |
| `/admin`                       | Panel: inicio con el resumen (solo administradora)                          |
| `/admin/productos`             | Lista de productos con búsqueda, filtros y paginación (solo administradora) |
| `/admin/productos/nuevo`       | Alta de un producto (solo administradora)                                   |
| `/admin/productos/[id]/editar` | Edición de un producto (solo administradora)                                |
| `/admin/cuenta`                | Cambiar la contraseña y cerrar sesión (solo administradora)                 |
| `/api/auth/*`                  | Rutas de autenticación (Better Auth)                                        |

**Estados HTTP.** Las páginas se transmiten con `loading.tsx`, así que una vez que empieza la respuesta el status ya no se puede cambiar a 404 (ver la sección "Status codes" de la doc de `loading` de Next). Por eso `src/proxy.ts` devuelve 404 antes del render (reescribe a una ruta que ninguna página sirve, y no a `/_not-found`, que en Vercel respondía 200), sin consultar la base, para una categoría que no existe y para un `/checkout/success?order=` que no es un UUID. Un producto o una orden con formato válido pero inexistente se resuelve con la base: la página muestra el "no encontrado" con `<meta name="robots" content="noindex">`, pero responde 200.

## Modelo de datos

La base es Postgres en Neon y el esquema está en [`src/db/schema.ts`](src/db/schema.ts). El dinero se guarda siempre en **centavos enteros** y se formatea solo al mostrarlo.

```mermaid
erDiagram
    products ||--o{ order_items : "se vende en"
    orders ||--|{ order_items : "contiene"
    user ||--o{ session : "inicia"
    user ||--o{ account : "ingresa con"
```

| Tabla                        | Campos principales                                                                                                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products`                   | `id` (texto, PK), `title`, `description`, `price_cents`, `stock`, `image_url`, `category` (enum de las 7 categorías), `published` (`false` = oculto), `created_at`, `updated_at`. Checks: precio y stock ≥ 0.                                                     |
| `orders`                     | `id` (UUID, PK), `first_name`, `last_name`, `phone`, `email`, `total_cents`, `status` (por defecto `pending`), `created_at`.                                                                                                                                      |
| `order_items`                | `id` (serial, PK), `order_id` (→ `orders`, borrado en cascada), `product_id` (→ `products`), `title_snapshot`, `unit_price_cents`, `quantity` (> 0). El título y el precio quedan fijos al momento de comprar.                                                    |
| `user`                       | `id` (texto, PK), `name`, `email` (único **sin distinguir mayúsculas**: índice sobre `lower(email)`), `email_verified`, `image`, `role` (enum `user_role`: `customer` por defecto, o `admin`), `banned`, `ban_reason`, `ban_expires`, `created_at`, `updated_at`. |
| `account`                    | Cómo ingresa cada usuario: `provider_id` (`credential` o `google`), `account_id`, `password` (hash, solo para contraseña), tokens de Google. Borrado en cascada con el usuario.                                                                                   |
| `session`                    | Sesiones activas: `token` (único), `expires_at`, `ip_address`, `user_agent`. Borrado en cascada con el usuario.                                                                                                                                                   |
| `verification`, `rate_limit` | Tokens de verificación y contadores del límite de intentos de login, que guarda la librería de autenticación.                                                                                                                                                     |

Las tablas `user`, `account`, `session`, `verification` y `rate_limit` son las que usa [Better Auth](https://www.better-auth.com/) (ver "Panel de administración" más arriba) y se generaron con su CLI, adaptadas al estilo del esquema. Sus nombres no se cambian sin ajustar también la configuración de la librería. Los roles salen de [`src/lib/roles.ts`](src/lib/roles.ts) (`USER_ROLES`, `isAdminRole`), que también define el enum de la base, igual que las categorías. Todo usuario nuevo es `customer`: el rol `admin` solo se asigna creando a la administradora con un script (ticket EH-65), nunca por registro público ni con Google.

Al enviar el checkout, la Server Action `createOrder` valida los datos con Zod y, en una transacción, guarda la orden y descuenta el stock. Un producto **oculto** (`published = false`) no aparece en la tienda ni en el sitemap, su detalle responde como inexistente y `createOrder` lo rechaza como si ya no existiera; se conserva en la base porque los pedidos lo referencian. El panel de administración lo lista con `getAdminProducts`.

## Panel de administración: estructura

Armada en EH-68; la lista de productos es de EH-71 y el alta, de EH-72. La edición y el ajuste de stock son de EH-73; ocultar y eliminar, de EH-74; los pedidos llegan con EH-75.

- **Estructura.** `src/app/admin/(panel)/layout.tsx` verifica la sesión y envuelve cada pantalla en `AdminShell` ([`src/components/admin/`](src/components/admin/)): encabezado con el nombre del panel, "Ver la tienda", quién ingresó y "Salir"; barra lateral desde 1024 px y barra inferior fija en el celular (un único `<nav>`, con `aria-current` en la sección actual); enlace "Ir al contenido" para el teclado. Las secciones se suman en `AdminNav.tsx`.
- **La tienda se oculta por pantalla, no por ruta.** El layout raíz marca el encabezado, el carrito, el footer y WhatsApp con `data-store-chrome`; la pantalla del panel (y el login) lleva `data-admin-screen` y `globals.css` oculta lo marcado cuando está presente. Así la 404 que ve un cliente en `/admin` es idéntica a cualquier otra 404 del sitio. Toda pantalla nueva del panel va dentro de `AdminShell` (lo hace el layout) y el esqueleto de carga lleva el marcador.
- **Inicio (`/admin`).** Contadores de productos: en total, publicados, ocultos, **agotados** (sin unidades) y **con stock bajo** (de 1 hasta `LOW_STOCK_THRESHOLD`, de [`src/lib/config.ts`](src/lib/config.ts)). Agotados y stock bajo se cuentan sobre todos los productos, publicados y ocultos, con el mismo criterio que la tienda (`getStockStatus`). El cálculo es `summarizeProducts` ([`src/lib/admin-summary.ts`](src/lib/admin-summary.ts)); `getAdminSummary` lo consulta y verifica la sesión por su cuenta. "Ver mis productos" lleva a la lista; "Cargar producto" figura como "Próximamente" hasta que exista la pantalla de alta (EH-72; se le pasa `href` en `page.tsx`).
- **Mi cuenta (`/admin/cuenta`).** Cambiar la contraseña (pide la actual, la nueva y su repetición; mínimo de 12 caracteres, igual que el script de creación) y cerrar sesión. Pasa por `/api/auth` (no por una Server Action) para que valga el límite de intentos de la librería; el servidor exige el largo (`minPasswordLength` en `auth-options.ts`) y comprueba la actual. Al cambiarla se cierran las sesiones de los demás dispositivos y esta sigue abierta.
- **Lista de productos (`/admin/productos`, EH-71).** Muestra todo lo cargado, publicado u oculto, de a 20 por página: tabla desde 1120 px (miniatura, nombre, categoría, precio, stock, estado y fecha) y tarjetas en el celular. "Agotado" (sin unidades) y "Stock bajo" (hasta `LOW_STOCK_THRESHOLD`) salen como `Badge` de color, junto a "Publicado" u "Oculto". Búsqueda por nombre (`toContainsPattern`), categoría, estado y orden (más recientes, nombre, menos stock) **viven en la URL** (`?q=&category=&status=&sort=&page=`), así que se conservan al recargar y se pueden compartir; se validan con Zod en [`src/lib/admin-product-filters.ts`](src/lib/admin-product-filters.ts) y un valor inválido se ignora. La consulta es `getAdminProductsPage` (cuenta el total aparte, pagina en la base, desempata por `id` para que las páginas no repitan filas y recorta una página que se pasa del final; verifica la sesión por su cuenta). Sin productos cargados invita a cargar el primero; con filtros sin resultados ofrece limpiarlos. Cada fila trae el **ajuste rápido de stock** y el enlace "Editar" (EH-73); ocultar y eliminar llegan con EH-74 en `AdminProductList`.

- **Cargar un producto (`/admin/productos/nuevo`, EH-72).** Formulario con nombre, categoría (de `CATEGORIES`), descripción opcional, precio, stock, foto opcional y "Mostrar en la tienda" (activado por defecto; apagado queda como borrador). El precio se escribe en pesos con coma o punto y **se convierte a centavos enteros sin coma flotante** (`parsePriceToCents` en [`src/lib/validation/product.ts`](src/lib/validation/product.ts)): `1.234,50` → `123450`, `1.234` → `123400`, `1234.5` → `123450`; el formato de EE. UU. (`1,234.50`) se rechaza y se pide reescribir. El esquema Zod es el mismo en el navegador y en la Server Action `createProduct` ([`actions.ts`](<src/app/admin/(panel)/productos/nuevo/actions.ts>)), que **vuelve a validar todo**: `requireAdmin()` → Zod → verifica la foto (`verifyUploadedImage`) → inserta → `revalidatePath` de la home, las categorías y la lista → vuelve a la lista con el aviso "Producto cargado". Si falla algo, el formulario conserva lo tipeado y muestra el error en su campo. El `id` lo genera el formulario (`crypto.randomUUID()`) y el insert ignora un `id` repetido (`onConflictDoNothing`), así que un doble clic o un reintento no duplican el producto; además el botón se bloquea mientras guarda. La foto sube directo a Vercel Blob al guardar (ver EH-69); sin foto el producto queda con `fallback.svg` y la lista lo marca "Sin foto". Si el servidor rechaza el producto, borra la foto recién subida (salvo que otro producto ya la use).

- **Editar un producto y ajustar el stock (`/admin/productos/[id]/editar`, EH-73).** La edición reutiliza el formulario del alta (`ProductForm` con la prop `product`), precargado; un id que no existe responde 404. La Server Action `updateProduct` (`requireAdmin()` → Zod → leer el producto → guardar) decide **en el servidor** qué cambió: si la foto es otra, comprueba la nueva y, **después de guardar**, borra la anterior (`deleteProductImage` ignora las locales de `public/`); si se la quita, vuelve la imagen genérica. El **stock solo se escribe si se lo cambió** en el formulario (`stock !== originalStock`): así guardar un cambio de precio no deshace una venta que entró con el formulario abierto. Cambiar el precio no altera los pedidos ya hechos (`order_items` guarda `unitPriceCents`) y el formulario lo aclara. En la lista, `StockAdjuster` (botones − / + y un campo numérico) llama a `adjustStock`, que es **una sola sentencia** `UPDATE ... SET stock = GREATEST(0, LEAST(tope, stock + delta)) RETURNING stock`: se calcula con el valor que hay en la base (no se lee y se reescribe), no baja de 0 y espera su turno sobre la fila que `createOrder` bloquea con `FOR UPDATE`. Cada cambio hace `revalidatePath` de la home, las categorías, `/item/<id>` y la lista, y muestra "Cambios guardados" o el error con `showToast`.
- **Ocultar, mostrar y eliminar (EH-74).** En cada fila de la lista y en un bloque "Retirar de la venta" de la edición. **Ocultar/Mostrar** (`setProductPublished`) se aplica al instante, sin confirmar, y refresca la tienda y el panel; es la forma normal de retirar un producto, porque los pedidos viejos lo siguen apuntando. **Eliminar** (`deleteProduct`) pide confirmación en un diálogo accesible (`ConfirmDialog` en `src/components/ui/`: `alertdialog`, foco en "Cancelar", foco atrapado, Esc, foco devuelto) con el aviso "Esto no se puede deshacer". Es un único `DELETE ... RETURNING`: si el producto está en `order_items`, la clave foránea lo rechaza (código `23503`), no se borra nada y el diálogo lo explica y ofrece ocultarlo; así nunca queda un pedido apuntando a un producto borrado, ni siquiera si el pedido entra justo antes. Al eliminar, se borra su foto del almacenamiento salvo que sea una imagen local o la use otro producto. Ambas acciones llaman a `requireAdmin()`.
- **Revisión de seguridad (EH-77).** Informe con hallazgos, decisiones y pendientes en [`docs/seguridad/revision-eh-77.md`](docs/seguridad/revision-eh-77.md). En el código: la **matriz de autorización** (`src/app/admin/authorization-matrix.test.ts`) ejecuta cada página, acción y ruta del panel como anónimo, cliente y administradora, y **falla si se agrega una nueva sin sumarla**; los encabezados de seguridad y la CSP salen de `src/lib/security-headers.ts`; los Route Handlers del panel comprueban el origen con `isSameOriginRequest`; y los errores del checkout se registran con `summarizeError`, sin los datos del cliente.
- **Componentes reutilizables** para las pantallas que siguen: `TextField`, `TextAreaField`, `SelectField` y `SubmitButton` en `src/components/admin/form/` (etiqueta, ayuda y error asociados con `aria-describedby`; `SubmitButton` toma el estado de carga del formulario), más `PageHeader`, `StatCard`, `ActionCard`, `EmptyState`, `AdminErrorState` y `AdminPageSkeleton`. Hay `loading.tsx` (también en `admin/` para antes de que haya estructura) y `error.tsx` del panel; la animación respeta `prefers-reduced-motion` (regla global de `globals.css`).

## Autenticación

Configurada en EH-64 con [Better Auth](https://www.better-auth.com/) (decisión en EH-61). El ingreso de la administradora (EH-65) está en `/admin/login`; el de los clientes con Google es de EH-66 (ver "Ingreso de clientes con Google") y el panel mismo, con la épica EH-60 (la estructura del panel es de EH-68; ver "Panel de administración: estructura").

| Archivo                                                                        | Qué hace                                                                                                                                |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/lib/auth-options.ts`](src/lib/auth-options.ts)                           | Configuración (sesión, cookies, límite de intentos, plugin `admin`). No importa la base, así que se prueba con un adaptador en memoria. |
| [`src/lib/auth.ts`](src/lib/auth.ts)                                           | Instancia de Better Auth con el adaptador de Drizzle sobre el cliente HTTP de Neon (solo servidor, `server-only`).                      |
| [`src/app/api/auth/[...all]/route.ts`](src/app/api/auth/%5B...all%5D/route.ts) | Monta todas las rutas de autenticación en `/api/auth/*`.                                                                                |
| [`src/lib/session.ts`](src/lib/session.ts)                                     | `getSession()` (memoizado por request), `requireUser()` y `requireAdmin()`.                                                             |

- **Quién entra al panel.** `requireAdmin()` lee la sesión y el rol de la **base de datos** en el servidor (la configuración no usa caché de cookie, así que quitar el rol o banear a alguien rige al instante). Sin sesión redirige a `/login`; con sesión de un cliente responde 404 para no revelar que el panel existe. Úsese en cada página, layout y Server Action del panel: el proxy no alcanza.
- **El proxy es solo una comprobación optimista.** Si se agrega protección de rutas en `src/proxy.ts`, solo debe verificar que exista la cookie de sesión (`getSessionCookie` de `better-auth/cookies`) y nunca consultar la base; la verificación real es la de `getSession()`/`requireAdmin()`.
- **Protección de `/admin` (EH-67).** Tres capas: (1) el **proxy** redirige a `/admin/login` a quien no tiene la cookie de sesión (solo mira que exista; nunca consulta la base); (2) el layout `src/app/admin/(panel)/layout.tsx` llama a `requireAdmin()`: sin sesión redirige al login y con la sesión de un cliente responde 404; (3) **cada página, Server Action y consulta del panel** vuelve a llamar a `requireAdmin()`: Next renderiza el layout y la página en paralelo, así que el `redirect()` del layout no impide que el contenido de la página viaje en la respuesta (se comprobó con una cookie falsa). Un cliente logueado ve la página 404 del sitio, pero con status 200 (el mismo límite de streaming de EH-59). La regla está en CLAUDE.md, un test falla si una página del panel no la cumple y `getAdminProducts` ya la cumple. El login queda fuera del grupo `(panel)` para no redirigirse a sí mismo.
- **`/admin` fuera de buscadores.** `noindex, nofollow` en la metadata del layout `src/app/admin/layout.tsx`, `Disallow: /admin` en `robots.txt`, ausente del sitemap, y los encabezados `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store` en todas sus respuestas (`next.config.ts` y el proxy). Ninguna pantalla de la tienda enlaza al panel.
- **Sesión.** Dura 7 días y se renueva como máximo una vez por día mientras la persona usa el sitio (`SESSION_MAX_AGE_SECONDS` y `SESSION_UPDATE_AGE_SECONDS`). La cookie es `httpOnly`, `sameSite=lax` y `secure` en producción.
- **Límite de intentos.** Todo se guarda en la tabla `rate_limit` (`storage: "database"`) y no en memoria, porque en serverless la memoria no se comparte entre instancias. El ingreso (`/api/auth/sign-in/email`) tiene dos topes: **por IP**, 10 intentos cada 15 minutos (`SIGN_IN_MAX_PER_IP`), y **por email**, bloqueo de 15 minutos tras 5 fallos seguidos (`LOGIN_MAX_FAILURES`, [`login-throttle.ts`](src/lib/login-throttle.ts)); ambos responden 429. El bloqueo por email cuenta igual para un email que no existe, así que no revela qué cuentas hay; a cambio, alguien podría bloquear a la dueña 15 minutos escribiendo su email mal a propósito. Un ingreso correcto borra los fallos.
- **Sin registro público.** El registro por email está desactivado: la administradora se crea con un script y los clientes entran con Google, siempre con rol `customer`. No existe ninguna forma pública de crear una cuenta `admin`.
- **Ingreso de la administradora (`/admin/login`).** Email y contraseña, con botón para mostrarla u ocultarla y `autocomplete` para gestores de contraseñas. Ante cualquier rechazo muestra el mismo mensaje ("Email o contraseña incorrectos"), exista o no la cuenta. El formulario ingresa por `/api/auth` (no por una Server Action) para que valgan los límites de arriba. Una cuenta `customer` no entra al panel: `requireAdmin()` le responde 404 aunque conozca la URL.
- **Ingreso de clientes con Google (`/ingresar`, EH-66).** Opcional: la compra como invitado sigue andando. El botón "Ingresar con Google" (`GoogleSignInButton`) llama a `authClient.signIn.social` y Better Auth redirige a Google y vuelve a `/api/auth/callback/google`. Todo usuario nuevo queda con rol `customer` (`defaultRole`). **La vinculación automática por email está desactivada** (`account.accountLinking.enabled: false` en `auth-options.ts`): por defecto, un Google con el mismo email que una cuenta existente se vincularía a ella y heredaría su rol; así, alguien con el email de la administradora **no** entra a su cuenta (el ingreso falla y se muestra un mensaje genérico, que tampoco revela que ese email tiene cuenta). Un test con el flujo real de Better Auth (Google simulado) lo cubre y falla si se reactiva. Quien ya entró con Google sigue entrando porque su cuenta de Google ya está vinculada. Sin las variables de Google (Preview Deployments), la pantalla dice que no está disponible y se sigue sin cuenta.
- **Destino de retorno seguro.** El enlace "Ingresar" del encabezado lleva la página actual en `?volver=`. [`safeReturnPath`](src/lib/safe-redirect.ts) solo acepta rutas relativas del propio sitio (una sola `/` inicial, sin `\`, sin caracteres de control, mismo origen al resolverla) y cae a la home si no; tampoco vuelve a `/ingresar` ni a `/api/` (bucles). Se valida en el servidor, en `/ingresar`, antes de pasárselo a Google.
- **Menú de cuenta (`AccountMenu`, en `NavBar`).** Sin sesión, un enlace "Ingresar" (solo el ícono en el celular; el texto queda para lectores de pantalla); con sesión, un botón con la foto (o la inicial) y el nombre que abre un panel con "Cerrar sesión". Es un _disclosure_ (botón con `aria-expanded` + panel), no `role="menu"`: se usa con Tab y Enter, Escape cierra y devuelve el foco, y tocar afuera o salir con Tab también cierra. La sesión se consulta **desde el navegador** (`authClient.useSession`) y no en el layout: leerla en el servidor (`headers()`) volvería dinámicas todas las páginas de la tienda. Mientras carga se reserva el lugar para que el encabezado no salte. La foto de Google se muestra con `next/image` (host `lh3.googleusercontent.com` en `remotePatterns`) y cae a la inicial si no carga.
- **Política de privacidad (`/privacidad`).** En español: se guardan nombre, email y foto de perfil de Google, para reconocer a la persona y mantener su sesión, y se pide el borrado por email (el de `STORE_INFO`, hoy ficticio como el resto de esos datos). Está enlazada desde `/ingresar`, el footer y el sitemap. **Falta cargar su dirección en la pantalla de consentimiento de Google** (Google Cloud Console > Pantalla de consentimiento de OAuth > Enlace de la política de privacidad): no es código.
- **Crear la cuenta o recuperar la contraseña.** No hay "olvidé mi contraseña" por email (no hay proveedor de emails): la recuperación es volver a correr el script, que es idempotente. Si el email ya existe le **resetea la contraseña**, lo deja con rol `admin` y cierra sus sesiones abiertas. Valida con Zod (email válido y al menos 12 caracteres) y **no imprime la contraseña**. El hash es el de la librería (`context.password.hash`), no uno propio.

  ```powershell
  $env:ADMIN_EMAIL = "<email de la dueña>"
  $env:ADMIN_PASSWORD = "<contraseña>"
  npm.cmd run db:create-admin
  Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD   # limpiar siempre al terminar
  ```

  Usa `DATABASE_URL` de `.env.local` (la rama `dev` de Neon). Para producción hay que definir también `$env:DATABASE_URL = "<connection string de producción>"` (y limpiarla después). `ADMIN_NAME` es opcional (por defecto "Administradora"). Si algo falla, el script muestra el motivo real (por ejemplo, que `DATABASE_URL` conserva los `< >` del ejemplo o que no se puede conectar al servidor) sin imprimir contraseñas ni connection strings. No guardar `ADMIN_PASSWORD` en `.env.local` ni en ningún archivo, y entregarle la contraseña inicial a la dueña por un canal privado.

- **Variables** (ver `.env.example`): `BETTER_AUTH_SECRET` (distinto en cada entorno) es obligatoria y `BETTER_AUTH_URL` también, salvo en los Preview Deployments (ver [Preview Deployments](#preview-deployments)); `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` son opcionales y, si falta alguna, el login con Google queda desactivado (los Preview Deployments no las tienen). Ninguna lleva el prefijo `NEXT_PUBLIC_`, así que no llegan al navegador.

- **Subida de imágenes (EH-69).** Las fotos que carga la dueña van a **Vercel Blob público**; las del seed siguen siendo locales. Hace falta `BLOB_READ_WRITE_TOKEN` (se crea el store en Vercel > Storage > Blob y se conecta al proyecto; para local, `vercel env pull` o copiarlo a `.env.local`). El navegador sube el archivo directo al almacenamiento con un permiso que emite `POST /api/admin/images` **solo a administradoras**, para un nombre `products/<uuid>.<jpg|png|webp>` y hasta 5 MB. Antes de guardar la URL en un producto, el servidor vuelve a comprobar el tamaño, el tipo y la **firma real** del archivo (`verifyUploadedImage` en `src/lib/images/storage.ts`) y borra el que no pase. `deleteProductImage` solo borra fotos subidas, nunca las de `public/images/products/`.

## Preview Deployments

Un Preview no debe tocar datos de producción: usa su propia base y su propio store de fotos. Se configura una vez, en los paneles de Neon y Vercel:

1. **Neon:** crear la rama `preview` a partir de `dev` (así ya tiene las tablas y los productos de prueba).
2. **Vercel > Storage, base de datos de Neon:** en la conexión con el proyecto dejar marcado solo **Production** (y sin crear una rama por despliegue).
3. **Vercel > Storage > Blob:** crear el store `entre-hilos-imagenes-preview` (público). Dejar `entre-hilos-imagenes` conectado solo a **Production** y conectar el nuevo solo a **Preview**.
4. **Vercel > Settings > Environment Variables**, solo para **Preview**: `DATABASE_URL` (la de la rama `preview`) y `BETTER_AUTH_SECRET` (uno distinto del de producción).
5. Crear la administradora de prueba contra la rama `preview` con `npm run db:create-admin` (ver más arriba), definiendo antes `DATABASE_URL`.
6. Volver a desplegar el Preview: las variables nuevas no afectan a los despliegues ya hechos.

No hace falta `BETTER_AUTH_URL` en Preview: cada despliegue usa las direcciones que le da Vercel (`VERCEL_URL` y `VERCEL_BRANCH_URL`, requiere "Automatically expose System Environment Variables"). El ingreso con Google no funciona en Preview.

Las migraciones no se aplican solas: un PR que cambie el esquema necesita `npm run db:migrate` con la `DATABASE_URL` de `preview` (y `DATABASE_URL_UNPOOLED` sin definir o apuntando a la misma rama).

## Seed de productos (Neon)

El catálogo vive en [`src/db/seed/products.json`](src/db/seed/products.json), que es la fuente del seed. Los ids de los productos se conservaron desde la versión original (ver [Historia](#historia)) para no romper las URLs `/item/<id>`.

`npm run db:seed` valida el JSON con Zod y hace upsert por `id`, así que se puede correr varias veces sin duplicar filas. Necesita que las tablas ya existan (`npm run db:migrate`).

| Destino                                                 | Comando                                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------- |
| Rama `dev` de Neon (usa `DATABASE_URL` de `.env.local`) | `npm run db:seed`                                                |
| Producción                                              | `DATABASE_URL=<connection string de producción> npm run db:seed` |

En PowerShell: `$env:DATABASE_URL="<connection string de producción>"; npm run db:seed`. Las variables ya definidas en el entorno tienen prioridad sobre `.env.local`. No escribir connection strings reales en el repositorio.

Cada producto usa una ilustración por categoría (estilo plano en 4:3 con los colores de la marca, EH-55) de `public/images/products/<categoría>.svg` (las fotos originales ya no están disponibles), y `ProductCard` muestra `fallback.svg` si una imagen no carga. Si se cambian las rutas en `products.json`, hay que volver a correr el seed.

## Gestión del proyecto en Jira

Este repositorio está conectado al proyecto de Jira **Entre Hilos**, clave **`EH`**:
**https://matiasvaldez33.atlassian.net/browse/EH**

Todo el trabajo (migración, corrección de errores y mejoras) está cargado ahí como épicas y tareas, con las dependencias marcadas con enlaces **"Blocks"**. Las tareas están escritas para que las pueda ejecutar un agente de IA: cada una trae contexto, archivos involucrados, pasos, criterios de aceptación y cómo verificarla.

### Épicas

| Épica                                                      | Contenido                                                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [EH-5](https://matiasvaldez33.atlassian.net/browse/EH-5)   | Fundaciones de la migración: Next.js, Neon, Vercel. Contiene las decisiones técnicas que aplican a todo el proyecto |
| [EH-6](https://matiasvaldez33.atlassian.net/browse/EH-6)   | Base de datos y capa de datos (Neon + Drizzle)                                                                      |
| [EH-7](https://matiasvaldez33.atlassian.net/browse/EH-7)   | Frontend en Next.js (App Router)                                                                                    |
| [EH-8](https://matiasvaldez33.atlassian.net/browse/EH-8)   | Corrección de errores detectados en la revisión del código                                                          |
| [EH-9](https://matiasvaldez33.atlassian.net/browse/EH-9)   | Mejoras funcionales de la tienda                                                                                    |
| [EH-10](https://matiasvaldez33.atlassian.net/browse/EH-10) | Calidad, tests, CI y documentación                                                                                  |

### Por dónde empezar

Para ver qué se puede hacer en cada momento, filtrar en Jira las tareas "Por hacer" cuyos bloqueos ya estén terminados.

### Etiquetas

| Etiqueta                    | Significado                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| `migracion`                 | Parte del pasaje a Next.js + Neon + Vercel                                                      |
| `bug`                       | Error detectado; siempre se entrega con un test de regresión                                    |
| `mejora`                    | Funcionalidad nueva                                                                             |
| `calidad` / `documentacion` | Herramientas, CI, tests y documentación                                                         |
| `requiere-humano`           | Necesita una acción de una persona (crear cuentas, cargar secretos); la IA solo guía y verifica |

### Convenciones para trabajar una tarea

- **Rama:** `EH-<número>-descripcion-corta`, creada desde `main`. Ejemplo: `EH-11-init-nextjs`.
- **Commits:** empiezan con la clave del ticket y siguen con un verbo en presente. Ejemplo: `EH-11 Inicializa el proyecto Next.js`.
- **Pull request:** título `EH-<número>: ...` y, en la descripción, los criterios de aceptación del ticket marcados.
- **Antes de cerrar una tarea:** que pasen `npm run lint`, `typecheck`, `format:check`, `test` y `build` (los mismos checks que corre la CI).

Con la app [GitHub for Jira](https://marketplace.atlassian.com/apps/1219592/github-for-jira) instalada en el sitio de Jira, las ramas, commits y pull requests que incluyen la clave aparecen solos en cada ticket.

## Historia

El proyecto nació como una app de React con Vite y Firebase (Firestore y Storage), hecha durante una formación en React JS. En noviembre de 2026 se migró a Next.js, Postgres (Neon) y Vercel (épicas [EH-5](https://matiasvaldez33.atlassian.net/browse/EH-5) a [EH-7](https://matiasvaldez33.atlassian.net/browse/EH-7)). Los productos se exportaron una sola vez de Firestore al JSON del seed, conservando sus ids; los pedidos de prueba no se migraron y las imágenes de Storage se reemplazaron por ilustraciones locales porque el bucket dejó de estar disponible.

## Agradecimientos

Agradezco enormemente esta formación y todas las personas que nos acompañaron! Espero poder ayudar a mi mamá con esta página y darle la tranquilidad que se merece.

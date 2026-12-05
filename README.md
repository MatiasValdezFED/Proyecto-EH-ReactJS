# Entre Hilos · Ecommerce en React JS

[![CI](https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS/actions/workflows/ci.yml/badge.svg)](https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS/actions/workflows/ci.yml)

Tienda online para **Entre Hilos**, una mercería familiar. Permite recorrer el catálogo por categoría, ver el detalle de cada producto, armar un carrito y enviar la orden de compra, que queda guardada en una base de datos Postgres (Neon).

> **Estado:** la app ya corre sobre **Next.js + Postgres (Neon) + Vercel**; el código original (Vite + Firebase) se eliminó. El plan completo y las tareas pendientes están en Jira (ver [Gestión del proyecto](#gestión-del-proyecto-en-jira)).

## Demo

Versión publicada en Vercel: **https://entre-hilos-mocha.vercel.app/**

Cada push a `main` se publica en producción y cada pull request genera un Preview Deployment con su propia URL.

### Hola! gracias por ver mi proyecto!

La motivación principal de este trabajo fue crear una tienda ecommerce para el negocio de mi mamá y poder darle una mano, potenciando sus ventas. Utilicé una paleta de colores acorde a su logo, de tonos vivos acorde al ambiente del local. La funcionalidad en general la pensé de forma sencilla, para que el usuario se lleve una experiencia rápida de compra.

## Funcionalidades

- **Catálogo** con todos los productos y filtro por categoría: Hilos, Tejidos, Cierres, Elásticos, Lanas, Lencería y Tinturas.
- **Búsqueda y orden** del catálogo por nombre y precio. El estado vive en la URL (`/?q=lana&sort=price-asc`, también dentro de una categoría) y el formulario funciona sin JavaScript.
- **Pedido por WhatsApp:** al terminar la compra se muestra el resumen de la orden y un botón que abre WhatsApp con el pedido ya escrito (sin email ni teléfono del cliente).
- **Detalle de producto** con descripción, stock y precio, y un contador para elegir la cantidad sin superar el stock.
- **Botón "Seguir comprando"** en el detalle, después de agregar un producto, para seguir navegando sin pasar por el carrito.
- **Carrito** con subtotal por producto, precio total, cambio de cantidades con los botones − y + (sin superar el stock), eliminación de productos y opción de vaciarlo. El ícono de la barra de navegación muestra la cantidad de unidades. El carrito se guarda en el navegador (`localStorage`, clave `entre-hilos:cart:v1`): sobrevive a recargar la página, se sincroniza entre pestañas y queda vacío después de una compra.
- **Checkout** con validación de campos obligatorios (teléfono y email), formato de email y confirmación del email. Al enviar, la orden se guarda en la base de datos y se muestra su número.
- **Diseño responsive (mobile first):** sin scroll horizontal desde 360 px. La barra de navegación se pliega en un menú por debajo de 768 px (el carrito siempre queda visible), el catálogo pasa de 1 columna (< 576 px) a 2 (< 992 px), 3 y 4 en escritorio, el detalle apila imagen y datos en celular, y los botones del carrito y el checkout ocupan todo el ancho. Los campos de formulario usan 16 px para evitar el zoom automático de iOS.
- **SEO y vista previa al compartir:** cada página tiene su `<title>` (`Lanas | Entre Hilos`), descripción y Open Graph en español (`es_AR`). Incluye favicon, imagen de vista previa de 1200×630 con el logo, `/sitemap.xml` (home, categorías y productos, leídos de la base) y `/robots.txt` (excluye `/cart` y `/checkout`). La vista previa de un producto usa su imagen si es PNG, JPG o WebP; con SVG usa la imagen de la marca, porque WhatsApp y LinkedIn no muestran SVG.
- **Nosotros, 404 y footer:** la página `/nosotros` tiene la historia del local, la dirección, los horarios, un mapa de Google Maps y un botón de WhatsApp; se enlaza desde la barra de navegación y desde el footer. Una ruta que no existe muestra una 404 con el estilo del sitio, un enlace al inicio y las categorías. **Los datos del local (dirección, horarios, mapa y email) son ficticios**: viven en `STORE_INFO` (`src/lib/config.ts`) y hay que reemplazarlos por los reales.
- **Botón flotante de WhatsApp** para contactar al local (más chico en celular, con espacio al final de la página para que no tape los botones).
- **Alertas** (Toastify) al agregar, borrar, vaciar o enviar el carrito, y un indicador de carga mientras se traen los productos.

Algunas lógicas de validación del checkout y el Loading fueron investigadas por fuera de las clases, en Internet y con ChatGPT.

## Tecnologías

| Uso                   | Herramienta                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| Framework             | [Next.js 16](https://nextjs.org/) (App Router) y [React 19](https://react.dev/)                  |
| Lenguaje              | [TypeScript](https://www.typescriptlang.org/)                                                    |
| Estilos y componentes | [Bootstrap 5](https://getbootstrap.com/) y [React-Bootstrap](https://react-bootstrap.github.io/) |
| Base de datos         | [Postgres en Neon](https://neon.tech/) con [Drizzle ORM](https://orm.drizzle.team/)              |
| Validación            | [Zod](https://zod.dev/)                                                                          |
| Alertas               | [Toastify](https://apvarun.github.io/toastify-js/)                                               |
| Íconos                | [React-Icons](https://react-icons.github.io/react-icons/)                                        |
| Tests                 | [Vitest](https://vitest.dev/) y [Testing Library](https://testing-library.com/)                  |
| Publicación           | [Vercel](https://vercel.com/)                                                                    |

## Cómo correrlo localmente

Requisitos: [Node.js](https://nodejs.org/) 20 o superior, npm y una base Postgres en [Neon](https://neon.tech/).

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

`NEXT_PUBLIC_SITE_URL` (opcional) es la URL pública del sitio y arma los enlaces absolutos del sitemap, de robots y de la vista previa. Si falta, en Vercel se usa la URL de producción del proyecto y, en local, `http://localhost:3000`.

### Scripts

| Comando               | Qué hace                                                        |
| --------------------- | --------------------------------------------------------------- |
| `npm run dev`         | Levanta el servidor de desarrollo con recarga automática.       |
| `npm run build`       | Genera la versión de producción.                                |
| `npm run start`       | Sirve la versión generada por `build`.                          |
| `npm run lint`        | Revisa el código con ESLint.                                    |
| `npm run typecheck`   | Revisa los tipos con TypeScript.                                |
| `npm run format`      | Da formato al código con Prettier (`format:check` solo revisa). |
| `npm test`            | Corre los tests con Vitest (`test:watch` queda escuchando).     |
| `npm run db:generate` | Genera una migración de Drizzle a partir de `src/db/schema.ts`. |
| `npm run db:migrate`  | Aplica las migraciones de `drizzle/` a la base.                 |
| `npm run db:studio`   | Abre Drizzle Studio para mirar la base.                         |
| `npm run db:seed`     | Carga los productos de `src/db/seed/products.json`.             |

### Integración continua

[GitHub Actions](.github/workflows/ci.yml) corre en cada pull request y en cada push a `main`: `lint`, `typecheck`, `format:check`, `test` y `build` (Node 22). El build usa un `DATABASE_URL` de mentira porque las páginas que leen la base son dinámicas y no la consultan al compilar. Para que nada se mergee sin pasar la CI, en GitHub: **Settings → Branches →** regla para `main` exigiendo el check `ci`.

## Estructura del proyecto

```
src/
├── app/            # Rutas (App Router), layout raíz y estilos globales
├── components/     # Componentes: layout, productos, carrito y checkout
├── db/             # Esquema de Drizzle, conexión y seed de productos
└── lib/            # Consultas, validación, formato y utilidades
drizzle/            # Migraciones SQL
scripts/            # Seed de la base (db:seed)
public/             # Logo, video de fondo e imágenes de productos
```

### Rutas

| Ruta                   | Pantalla                                 |
| ---------------------- | ---------------------------------------- |
| `/`                    | Catálogo completo                        |
| `/category/[category]` | Catálogo filtrado por categoría          |
| `/item/[id]`           | Detalle de un producto                   |
| `/cart`                | Carrito                                  |
| `/checkout`            | Finalizar compra                         |
| `/checkout/success`    | Resumen de la orden y envío por WhatsApp |
| `/nosotros`            | Historia, dirección, horarios y mapa     |
| `/sitemap.xml`         | Sitemap (home, categorías y productos)   |
| `/robots.txt`          | Reglas para buscadores                   |

**Estados HTTP.** Las páginas se transmiten con `loading.tsx`, así que una vez que empieza la respuesta el status ya no se puede cambiar a 404 (ver la sección "Status codes" de la doc de `loading` de Next). Por eso `src/proxy.ts` devuelve 404 antes del render, sin consultar la base, para una categoría que no existe y para un `/checkout/success?order=` que no es un UUID. Un producto o una orden con formato válido pero inexistente se resuelve con la base: la página muestra el "no encontrado" con `<meta name="robots" content="noindex">`, pero responde 200.

## Base de datos

La base es Postgres en Neon y el esquema está en [`src/db/schema.ts`](src/db/schema.ts):

- **`products`**: `id`, `title`, `description`, `price_cents`, `stock`, `image_url`, `category` y `created_at`. Los precios se guardan en centavos.
- **`orders`**: una fila por compra, con los datos del comprador, el total en centavos y el estado.
- **`order_items`**: los productos de cada orden, con el título y el precio unitario al momento de comprar y la cantidad.

Al enviar el checkout, la Server Action `createOrder` valida los datos con Zod y, en una transacción, guarda la orden y descuenta el stock.

## Seed de productos (Neon)

Los productos que vivían en Firestore se exportaron una única vez a [`src/db/seed/products.json`](src/db/seed/products.json) (el script de exportación se eliminó junto con el código de Firebase). Ese JSON es la fuente del seed y conserva los ids originales, para no romper las URLs `/item/<id>`. La colección `ordenes` no se migró (eran pedidos de prueba).

`npm run db:seed` valida el JSON con Zod y hace upsert por `id`, así que se puede correr varias veces sin duplicar filas. Necesita que las tablas ya existan (`npm run db:migrate`).

| Destino                                                 | Comando                                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------- |
| Rama `dev` de Neon (usa `DATABASE_URL` de `.env.local`) | `npm run db:seed`                                                |
| Producción                                              | `DATABASE_URL=<connection string de producción> npm run db:seed` |

En PowerShell: `$env:DATABASE_URL="<connection string de producción>"; npm run db:seed`. Las variables ya definidas en el entorno tienen prioridad sobre `.env.local`. No escribir connection strings reales en el repositorio.

Las imágenes originales de Firebase Storage ya no están disponibles (el bucket devuelve HTTP 402). Cada producto usa una ilustración por categoría de `public/images/products/<categoría>.svg`, y `ProductCard` muestra `fallback.svg` si una imagen no carga. Si se cambian las rutas en `products.json`, hay que volver a correr el seed.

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

Las tareas sin bloqueos son **[EH-11](https://matiasvaldez33.atlassian.net/browse/EH-11)** (inicializar Next.js) y **[EH-12](https://matiasvaldez33.atlassian.net/browse/EH-12)** (crear la base en Neon). Para ver qué se puede hacer en cada momento, filtrar en Jira las tareas "Por hacer" cuyos bloqueos ya estén terminados.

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
- **Antes de cerrar una tarea:** que pasen lint, typecheck, tests y build (los comandos se definen en EH-13 y EH-14).

Con la app [GitHub for Jira](https://marketplace.atlassian.com/apps/1219592/github-for-jira) instalada en el sitio de Jira, las ramas, commits y pull requests que incluyen la clave aparecen solos en cada ticket.

## Agradecimientos

Agradezco enormemente esta formación y todas las personas que nos acompañaron! Espero poder ayudar a mi mamá con esta página y darle la tranquilidad que se merece.

# Entre Hilos · Ecommerce en React JS

Tienda online para **Entre Hilos**, una mercería familiar. Permite recorrer el catálogo por categoría, ver el detalle de cada producto, armar un carrito y enviar la orden de compra, que queda guardada en Firebase.

> **Estado:** hay una migración planificada a **Next.js + Postgres (Neon) + Vercel**. Este README describe la versión actual (Vite + Firebase). El plan completo y su avance están en Jira (ver [Gestión del proyecto](#gestión-del-proyecto-en-jira)).

## Demo

Versión publicada en Vercel: **https://entre-hilos-mocha.vercel.app/**

Cada push a `main` se publica en producción y cada pull request genera un Preview Deployment con su propia URL.

### Hola! gracias por ver mi proyecto!

La motivación principal de este trabajo fue crear una tienda ecommerce para el negocio de mi mamá y poder darle una mano, potenciando sus ventas. Utilicé una paleta de colores acorde a su logo, de tonos vivos acorde al ambiente del local. La funcionalidad en general la pensé de forma sencilla, para que el usuario se lleve una experiencia rápida de compra.

## Funcionalidades

- **Catálogo** con todos los productos y filtro por categoría: Hilos, Tejidos, Cierres, Elásticos y Lanas.
- **Detalle de producto** con descripción, stock y precio, y un contador para elegir la cantidad sin superar el stock.
- **Botón "Seguir comprando"** en el detalle, después de agregar un producto, para seguir navegando sin pasar por el carrito.
- **Carrito** con subtotal por producto, precio total, eliminación de productos y opción de vaciarlo. El ícono de la barra de navegación muestra la cantidad de unidades.
- **Checkout** con validación de campos obligatorios (teléfono y email), formato de email y confirmación del email. Al enviar, la orden se guarda en Firestore y se muestra su número.
- **Botón flotante de WhatsApp** para contactar al local.
- **Alertas** (Toastify) al agregar, borrar, vaciar o enviar el carrito, y un indicador de carga mientras se traen los productos.

Algunas lógicas de validación del checkout y el Loading fueron investigadas por fuera de las clases, en Internet y con ChatGPT.

## Tecnologías

| Uso                           | Herramienta                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| Interfaz                      | [React 18](https://react.dev/)                                                                   |
| Entorno de desarrollo y build | [Vite 4](https://vitejs.dev/)                                                                    |
| Navegación                    | [React Router 6](https://reactrouter.com/)                                                       |
| Estilos y componentes         | [Bootstrap 5](https://getbootstrap.com/) y [React-Bootstrap](https://react-bootstrap.github.io/) |
| Base de datos                 | [Firebase / Cloud Firestore](https://firebase.google.com/docs/firestore)                         |
| Alertas                       | [Toastify](https://apvarun.github.io/toastify-js/)                                               |
| Íconos                        | [React-Icons](https://react-icons.github.io/react-icons/)                                        |

## Cómo correrlo localmente

Requisitos: [Node.js](https://nodejs.org/) 18 o superior y npm.

```bash
git clone https://github.com/MatiasValdezFED/Proyecto-EH-ReactJS.git
cd Proyecto-EH-ReactJS
npm install
npm run dev
```

Después abrí http://localhost:5173/ en el navegador.

### Scripts

| Comando           | Qué hace                                                  |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Levanta el servidor de desarrollo con recarga automática. |
| `npm run build`   | Genera la versión de producción en la carpeta `dist/`.    |
| `npm run preview` | Sirve localmente la versión generada por `build`.         |
| `npm run lint`    | Revisa el código con ESLint.                              |

## Estructura del proyecto

```
src/
├── main.jsx                      # Punto de entrada: inicializa Firebase y monta la app
├── App.jsx                       # Rutas de la aplicación
├── index.css                     # Estilos propios
├── assets/images/                # Logo y video de fondo
├── context/
│   └── ShoppingCartContext.jsx   # Estado global del carrito
└── components/
    ├── NavBar.jsx                # Barra de navegación, categorías y botón de WhatsApp
    ├── CartWidget.jsx            # Ícono del carrito con contador
    ├── ItemListContainer.jsx     # Trae los productos de Firestore (todos o por categoría)
    ├── ItemList.jsx              # Grilla de productos
    ├── Item.jsx                  # Tarjeta de un producto
    ├── ItemDetailConteiner.jsx   # Trae un producto por id
    ├── ItemDetail.jsx            # Vista de detalle
    ├── ItemCount.jsx             # Contador de cantidad
    ├── Cart.jsx                  # Carrito
    ├── Checkout.jsx              # Formulario y envío de la orden
    └── Loading.jsx               # Indicador de carga
```

### Rutas

| Ruta                  | Pantalla                        |
| --------------------- | ------------------------------- |
| `/`                   | Catálogo completo               |
| `/category/:category` | Catálogo filtrado por categoría |
| `/item/:id`           | Detalle de un producto          |
| `/cart`               | Carrito                         |
| `/checkout`           | Finalizar compra                |

## Datos en Firebase

La configuración del proyecto de Firebase está en `src/main.jsx`. La app usa dos colecciones de Firestore:

- **`productos`**: cada documento tiene `title`, `description`, `price`, `stock`, `imagen` (URL de la imagen) y `category` (una de las categorías de la barra de navegación, escrita igual).
- **`ordenes`**: se crea un documento por cada compra con `apellido`, `name`, `phone`, `email`, `Carrito` (los productos con su cantidad), `Total` y `Fecha`.

## Seed de productos (Neon)

Los productos que vivían en Firestore se exportaron una única vez a [`src/db/seed/products.json`](src/db/seed/products.json) (con `scripts/export-firestore.ts`, que ya no hace falta correr: el SDK `firebase` no es dependencia del proyecto). Ese JSON es la fuente del seed y conserva los ids originales, para no romper las URLs `/item/<id>`. La colección `ordenes` no se migró (eran pedidos de prueba).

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
- **Commits:** empiezan con la clave del ticket. Ejemplo: `EH-11: mueve el código Vite a legacy-vite/`.
- **Pull request:** título `EH-<número>: ...` y, en la descripción, los criterios de aceptación del ticket marcados.
- **Antes de cerrar una tarea:** que pasen lint, typecheck, tests y build (los comandos se definen en EH-13 y EH-14).

Con la app [GitHub for Jira](https://marketplace.atlassian.com/apps/1219592/github-for-jira) instalada en el sitio de Jira, las ramas, commits y pull requests que incluyen la clave aparecen solos en cada ticket.

## Agradecimientos

Agradezco enormemente esta formación y todas las personas que nos acompañaron! Espero poder ayudar a mi mamá con esta página y darle la tranquilidad que se merece.

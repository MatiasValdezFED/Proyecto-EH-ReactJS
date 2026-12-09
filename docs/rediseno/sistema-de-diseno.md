# Sistema de diseño

Documento de la tarea [EH-46](https://matiasvaldez33.atlassian.net/browse/EH-46), parte de la épica [EH-44](https://matiasvaldez33.atlassian.net/browse/EH-44). Es la base común del rediseño: tokens, tipografía y componentes. Los valores salen de la dirección visual aprobada en [referencias.md](referencias.md). **Esta tarea no cambia el diseño de ninguna pantalla**: solo mueve colores y medidas a variables, carga las tipografías y deja listos los componentes que usarán las tareas siguientes.

## Dónde vive cada cosa

| Qué                             | Dónde                                                                  |
| ------------------------------- | ---------------------------------------------------------------------- |
| Tokens (variables CSS)          | [`src/styles/tokens.css`](../../src/styles/tokens.css)                 |
| Tipografías (`next/font`)       | [`src/app/layout.tsx`](../../src/app/layout.tsx)                       |
| Estilos globales y de pantallas | [`src/app/globals.css`](../../src/app/globals.css) (usa solo tokens)   |
| Componentes base                | [`src/components/ui/`](../../src/components/ui/) (CSS Modules + tests) |
| Importación de los componentes  | `import { Button, Card } from "@/components/ui";`                      |

Regla: **ningún archivo CSS lleva colores hex ni medidas sueltas fuera de `tokens.css`**. Si falta un valor, se agrega allí. Quedan literales solo los bordes de 1–2 px, los tamaños de imágenes e íconos y los breakpoints de `@media` (CSS no admite variables ahí).

## Tokens

Todos están en `:root`. Los nombres no dependen de la marca (`--color-brand`, no `--color-bordo`) para poder cambiar un valor sin tocar su uso.

### Color

| Token                                                  | Valor                           | Uso                                                      |
| ------------------------------------------------------ | ------------------------------- | -------------------------------------------------------- |
| `--color-brand`, `-dark`, `-darker`                    | `#72002E`, `#5A0024`, `#4A001E` | Marca; hover y presionado                                |
| `--color-on-brand`                                     | `#FFFFFF`                       | Texto sobre la marca (contraste 12,0)                    |
| `--color-bg`                                           | `#FAF6F0`                       | Fondo de página (crema cálido)                           |
| `--color-surface`, `--color-surface-tint`              | `#FFFFFF`, `#FBF1F4`            | Tarjetas y campos; ilustraciones y destacados            |
| `--color-text`, `--color-text-muted`                   | `#2A1A20`, `#6B5560`            | Texto principal (15,4) y de apoyo (6,3)                  |
| `--color-border`, `--color-border-strong`              | marca al 25 %, marca            | Divisores; bordes de campos                              |
| `--color-accent`, `--color-on-accent`                  | `#C98B2B`, texto principal      | Insignias y detalles. **Siempre con texto oscuro** (5,7) |
| `--color-success` / `-soft`                            | `#2F6B4F` / `#E6F2EC`           | Éxito (5,5 sobre su fondo)                               |
| `--color-error` / `-soft`                              | `#B00020` / `#FDEAED`           | Error (7,3 sobre blanco, 6,3 sobre su fondo)             |
| `--color-warning` / `-soft`                            | `#7A4B00` / `#FFF3D6`           | Aviso (6,7 sobre su fondo)                               |
| `--color-whatsapp`, `--color-overlay`, `--color-focus` | `#008000`, negro al 50 %, marca | Botón flotante, capa sobre el video, anillo de foco      |

Los contrastes son relaciones WCAG (mínimo AA: 4,5). Combinaciones descartadas en [referencias.md](referencias.md): blanco sobre mostaza (2,9) y gris rosado sobre crema (4,2).

### Tipografía

| Token                         | Valor                                                                     |
| ----------------------------- | ------------------------------------------------------------------------- |
| `--font-heading`              | Fraunces, con respaldo serif                                              |
| `--font-body`                 | Inter, con respaldo del sistema                                           |
| `--text-xs` … `--text-4xl`    | Escala fluida con `clamp()`: crece con el ancho sin saltos por breakpoint |
| `--leading-tight/snug/normal` | 1,1 · 1,3 · 1,5                                                           |
| `--weight-regular…bold`       | 400 · 500 · 600 · 700                                                     |

La escala fluida: `--text-base` va de 16 a 17 px y `--text-3xl` (el `h1`) de 30 a 44 px entre 360 y 1280 px de pantalla.

### Espaciado, radios, sombras, movimiento y capas

| Grupo      | Tokens                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Espaciado  | `--space-1` (4 px) · `-2` (8) · `-2-5` (10) · `-3` (12) · `-4` (16) · `-5` (20) · `-6` (24) · `-8` · `-10` · `-12` · `-16` · `-20` (80) |
| Márgenes   | `--page-gutter` (16 / 40 / 80 px según el ancho), `--container-max` (1320 px), `--container-narrow` (720 px)                            |
| Radios     | `--radius-sm` 4 · `-md` 8 · `-lg` 16 · `-xl` 24 · `-2xl` 40 · `-3xl` 48 (tarjeta de producto) · `-pill`                                 |
| Sombras    | `--shadow-sm` (reposo) · `--shadow-md` (tarjeta) · `--shadow-lg` (flotante o elevada)                                                   |
| Movimiento | `--duration-fast` 150 ms · `-base` 300 ms · `-slow` 450 ms; `--ease-standard`, `--ease-out`, `--ease-emphasized`                        |
| Capas      | `--z-sticky` 20 · `--z-floating` 50 · `--z-overlay` 100                                                                                 |
| Header     | `--header-height` 72 px (lo que ocupa en el flujo) · `--header-height-compact` 56 px (lo que se ve al hacer scroll)                     |

Las duraciones y curvas son las de los [principios de animación](referencias.md#principios-de-animación); la infraestructura para animar está en la sección [Movimiento](#movimiento-eh-47).

## Tipografía cargada

`src/app/layout.tsx` carga las dos familias aprobadas con `next/font/google`: se **autoalojan** (no se pide nada a Google en tiempo de ejecución), con `display: swap` y un fallback con métricas ajustadas que evita saltos de layout. Cada una expone una variable CSS (`--font-fraunces`, `--font-inter`) que consumen los tokens `--font-heading` y `--font-body`.

- **Inter** (variable) para todo el texto, botones y formularios.
- **Fraunces**, solo peso 600, para los títulos **h1 a h3**. Los h4 a h6 (por ejemplo el nombre en la tarjeta de producto) quedan en Inter; así las pantallas sin títulos grandes, como la home, no descargan Fraunces. EH-51 puede cambiarlo si decide usar Fraunces en la tarjeta.
- Ninguna de las dos se precarga (`preload: false`): precargarlas empeoraba el LCP medido (ver "Medición").

## Componentes base

Están en `src/components/ui/`, cada uno con su CSS Module y su test. No tienen lógica de negocio: solo presentación y accesibilidad. Los estilos solo usan tokens y respetan `prefers-reduced-motion`.

| Componente   | Props principales                                                                                            | Notas                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`     | `variant` (`primary` · `secondary` · `ghost`), `size` (`sm` · `md` · `lg`), `loading`, `fullWidth`, `href`   | Con `href` se renderiza como enlace de Next con el mismo aspecto. `loading` bloquea la acción y avisa `aria-busy`. `md` y `lg` tienen 44 px de alto mínimo.                                                     |
| `Badge`      | `variant` (`neutral` · `brand` · `accent` · `success` · `error` · `warning`)                                 | Para "Últimas unidades", "Sin stock", "Nuevo". El acento lleva texto oscuro.                                                                                                                                    |
| `Card`       | `as` (`div` · `article` · `section` · `aside` · `li`), `padding`, `tone` (`surface` · `tint`), `interactive` | `interactive` sube 2 px y acentúa la sombra al pasar el mouse; solo se anima `transform` y `opacity`.                                                                                                           |
| `Container`  | `as`, `size` (`default` 1320 px · `narrow` 720 px)                                                           | Centra y aplica `--page-gutter` a los costados.                                                                                                                                                                 |
| `IconButton` | `label` (nombre accesible), atributos de `<button>` y `ref`                                                  | Botón redondo de 44 px que solo lleva un ícono; el ícono se oculta a los lectores y el nombre sale de `label`.                                                                                                  |
| `Drawer`     | `open`, `onClose`, `title`, `side` (`right` · `left`), `id`                                                  | Panel lateral modal; ver [Header y navegación](#header-y-navegación-eh-48).                                                                                                                                     |
| `Skeleton`   | `shape` (`text` · `rect` · `circle`), `width`, `height`                                                      | Decorativo (`aria-hidden`): la pantalla debe avisar la carga con `aria-busy`. Pulsa con opacidad; es el único movimiento en bucle permitido junto al indicador de `Button`, porque comunica un estado de carga. |

Ejemplo:

```tsx
import { Badge, Button, Card } from "@/components/ui";

<Card as="article" interactive>
  <Badge variant="accent">Últimas unidades</Badge>
  <Button href={`/item/${id}`} variant="secondary" size="sm">
    Ver detalle
  </Button>
</Card>;
```

Los tests no dependen de los nombres de clase (los CSS Modules los vuelven únicos): comprueban roles, atributos `data-*` (`data-variant`, `data-size`, `data-loading`…) y accesibilidad.

### Botones sueltos y `ui-button`

Los `<button>` y `<a class="btn">` de las pantallas actuales todavía usan el estilo global heredado (`button:not(.ui-button)` en `globals.css`, ya sobre tokens). `Button` lleva la clase `ui-button`, que lo deja fuera de esa regla. Cada pantalla pasa a `Button` cuando se rediseña (EH-48 a EH-52); al terminar, la regla heredada se elimina.

## Header y navegación (EH-48)

Tarea [EH-48](https://matiasvaldez33.atlassian.net/browse/EH-48). Reemplaza la barra de `react-bootstrap` por un encabezado propio. Los archivos están en `src/components/layout/` (`NavBar`, `HeaderSearch`, `CartWidget`, cada uno con su CSS Module y su test) y `src/components/ui/` (`Drawer`, `IconButton`).

### Cómo se comporta

| Pieza                | Comportamiento                                                                                                                                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header fijo          | `position: sticky`. Ocupa siempre `--header-height` en el flujo; al pasar los 8 px de scroll solo cambia el alto **visible** de la barra (72 → 56 px), el logo (56 → 40 px) y aparecen sombra y desenfoque. El contenido no se mueve: CLS 0 medido. |
| Categorías           | Desde 1024 px van en la barra. Por debajo, en un panel lateral (con 8 entradas no entran en 768 px). Los enlaces de la barra están siempre en el HTML del servidor.                                                                                 |
| Enlace activo        | `aria-current="page"` según `usePathname()`, también dentro del panel.                                                                                                                                                                              |
| Buscador             | Un ícono abre una barra sobre el header. Normaliza con `normalizeQuery` y envía a `/?q=…` con `buildCatalogHref`, igual que el catálogo; sin texto no navega. Se cierra con Esc, con el botón o al buscar, y devuelve el foco al ícono.             |
| Contador del carrito | Un salto breve (300 ms, una vez) cuando cambia la cantidad; no se anima al cargar la página.                                                                                                                                                        |

### `Drawer` (reutilizable)

Panel lateral modal que usan el menú móvil y el mini-carrito ([EH-49](https://matiasvaldez33.atlassian.net/browse/EH-49), ver "Mini-carrito lateral").

- Es un `role="dialog"` con `aria-modal`, nombrado por su título. Se dibuja en `document.body` con un portal porque el header es `sticky` y crea su propio contexto de apilamiento (un panel dentro quedaría por debajo del botón de WhatsApp).
- **Foco**: entra al primer control al abrir, queda atrapado con Tab y Shift+Tab, y vuelve al botón que lo abrió al cerrar.
- **Cierre**: Esc, botón "Cerrar", tocar el fondo, elegir un enlace, cambiar la ruta, o agrandar la ventana hasta que las categorías pasen a la barra.
- Mientras está abierto la página no se desplaza. Cerrado queda `inert` y con `aria-hidden`.
- Animación: solo `transform` (panel) y `opacity` (fondo), 300 ms.
- `footer` opcional: zona fija al pie (total y botones del mini-carrito). Lo que va en `children` se desplaza por su cuenta.

```tsx
const [open, setOpen] = useState(false);

<IconButton label="Abrir carrito" aria-expanded={open} aria-controls="mini-carrito" onClick={() => setOpen(true)}>
  <FaBagShopping />
</IconButton>
<Drawer id="mini-carrito" open={open} onClose={() => setOpen(false)} title="Tu carrito">
  …
</Drawer>
```

## Mini-carrito lateral (EH-49)

Tarea [EH-49](https://matiasvaldez33.atlassian.net/browse/EH-49). `CartDrawer` (`src/components/cart/`) usa `Drawer` y se monta una sola vez en `layout.tsx`, dentro de `CartProvider`.

- **Estado**: `drawerOpen`, `openDrawer` y `closeDrawer` viven en `CartProvider` (`useCart()`). Lo abren el botón del carrito del header (ya no es un enlace a `/cart`: lleva `aria-haspopup="dialog"`, `aria-expanded` y `aria-controls="mini-carrito"`) y `AddToCart` después de agregar. La página completa sigue en "Ver carrito".
- **Contenido**: miniatura, nombre, precio por unidad, `QuantityStepper` (con el tope de stock y el aviso "Máximo disponible"), eliminar y subtotal por producto; al pie, el total, "Finalizar compra" (`/checkout`) y "Ver carrito" (`/cart`). Sin productos: texto y enlace "Ver productos". Los cambios pasan por las mismas acciones de `CartProvider`, así que se guardan en `localStorage` y se sincronizan entre pestañas como siempre.
- **Cierre**: Esc, botón "Cerrar", fondo, elegir un enlace o cambiar la ruta (por ejemplo "atrás").
- **Foco**: vuelve al elemento que tenía el foco al abrir. Por eso `AddToCart` ya no reemplaza su botón por los enlaces "Ir al carrito" y "Seguir comprando": el botón queda en pantalla y el panel cubre ese papel.
- **Avisos**: el toast "Producto añadido" se reemplazó por la apertura del panel. Se conservan los de stock ("Solo hay N unidades…"), "Producto Borrado" y "Carrito Vaciado".
- **No dibuja nada hasta la primera apertura.** Es la misma lección de EH-48: el panel está en todas las páginas, apenas fuera de pantalla, y sus enlaces se prefetchearían en cada carga y sus `h3` harían bajar Fraunces. La lista y los botones se montan al abrir por primera vez y después se conservan (la salida animada no muestra un panel vacío).
- **Subtotal y total**: no hay envío ni descuentos, así que el subtotal de cada producto suma exactamente el total.
- Capturas a 360 y 1280 px en [`capturas-eh-49/`](capturas-eh-49/).
- **Medición** (7 de diciembre de 2026, Lighthouse móvil, 3 corridas, `next build && next start`, página `/`): rendimiento **87**, accesibilidad **100**, LCP 2,4–2,5 s, CLS 0,213, TBT 10 ms. Es idéntico a EH-48 (87 / 2,4 s / 0,213 / 10 ms): sin regresión. En esa corrida el carrito estaba vacío; que el panel cerrado no dibuje enlaces ni títulos (y por eso no haya prefetch) lo cubre un test de `CartDrawer`, y la carga no pidió `/cart` ni `/checkout`.

### Movimiento reducido

Ni el panel, ni el buscador, ni el header, ni el contador declaran su propia excepción: los cubre la regla global de [Movimiento](#movimiento-eh-47), que anula todas las transiciones y animaciones.

### Capturas y medición

Capturas a 360, 768 y 1280 px en [`capturas-eh-48/`](capturas-eh-48/): barra completa y compacta, panel lateral abierto y buscador abierto. En 768 px las categorías van en el panel (con 8 entradas no entran en la barra); desde 1024 px van en la barra.

| Caso                        | Rendimiento | Accesibilidad | LCP       | CLS   | TBT   | JS de `/` (crudo / gzip) |
| --------------------------- | ----------- | ------------- | --------- | ----- | ----- | ------------------------ |
| Antes (`main`, EH-47)       | 88          | —             | 2,4–2,5 s | 0,201 | 10 ms | 732,9 KB / 226,4 KB      |
| Con el header nuevo (EH-48) | 87          | 100           | 2,4 s     | 0,213 | 10 ms | 707,4 KB / 218,0 KB      |

Medido el 7 de diciembre de 2026 con Lighthouse móvil, 3 corridas idénticas, sobre `next build && next start`.

- **JS: −25,5 KB crudo / −8,4 KB gzip** al retirar `react-bootstrap`.
- **CLS +0,012, anterior a esta tarea.** Todo el CLS es el desplazamiento del footer: la home muestra primero `loading.tsx` (corta) y después el contenido largo, y el footer salta. El header, 10 px más bajo que la barra de Bootstrap, solo cambia el punto desde el que parte el footer. Lo corrige [EH-51](https://matiasvaldez33.atlassian.net/browse/EH-51) (estados de carga con altura reservada). Dentro del header el CLS es 0: el contenido (`main`) queda en 72 px antes, durante y después de compactar.
- **Dos regresiones encontradas midiendo y corregidas** (con ellas el LCP subía a 2,6 s y el puntaje a 86):
  1. El título "Menú" del panel es un `h2`, y los `h1`–`h3` usan Fraunces: como el texto existe en el DOM aunque el panel esté cerrado, el navegador descargaba Fraunces (+18 KB) en todas las páginas. El título del panel usa Inter.
  2. Los enlaces del panel están en el DOM apenas fuera de pantalla, y Next prefetcheaba los 8 en cada carga (12 requests de más). Llevan `prefetch={false}`.

### Decisiones

- **El logo se muestra como una ficha redondeada.** El archivo `logo.jpg` es un cuadrado con fondo propio (bordó) y el header pasó a crema, según la dirección aprobada. Una versión horizontal con fondo transparente lo integraría mejor; queda como sugerencia para [EH-55](https://matiasvaldez33.atlassian.net/browse/EH-55).
- **Los botones del header llevan `ui-button`** (vía `IconButton` y `Button`) para quedar fuera del estilo heredado de botones sueltos.
- **El CSS de Bootstrap sigue cargado**: otras pantallas aún usan `btn`, `card`, `list-group`, `container`, `spinner-border` y `visually-hidden`. Ver "Qué se hace con Bootstrap".

## Home moderna (EH-50)

Tarea [EH-50](https://matiasvaldez33.atlassian.net/browse/EH-50). Los componentes están en `src/components/home/` y `src/app/page.tsx` los compone: héroe → categorías → destacados → cómo comprar → catálogo completo.

| Sección              | Componente                                        | De dónde sale                                                                  | Animación                                                                                                                                        |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Héroe                | `Hero` + `HeroVideo`                              | Textos fijos; portada `public/images/hero-poster.jpg` (un fotograma del video) | Titular, subtítulo y botón entran con fundido y subida de 16 px (450 ms, escalonados 80 ms). No usa `Reveal` porque ya está a la vista al cargar |
| Categorías           | `CategoryGrid`                                    | `CATEGORIES` y `public/images/products/<slug>.svg`                             | `Stagger`; al pasar el mouse sube 2 px (`Card interactive`) y la ilustración hace zoom                                                           |
| Productos destacados | `FeaturedProducts`                                | `getFeaturedProducts()` en `src/lib/products.ts`                               | `Reveal`                                                                                                                                         |
| Cómo comprar         | `HowToBuy`                                        | Textos fijos del flujo real                                                    | `Stagger`                                                                                                                                        |
| Todos los productos  | `CatalogToolbar` + `CatalogResults` (sin cambios) | `getProducts()`                                                                | —                                                                                                                                                |

- **Criterio de "destacados":** los más recientes con stock (`stock > 0`, `created_at` descendente, empate por título; 4 productos). No hay campo de oferta ni de popularidad y no se inventa ninguno. Si no hay productos con stock, la sección no se muestra.
- **"Cómo comprar" describe el flujo real:** elegir productos → armar el pedido (carrito y checkout) → enviarlo por WhatsApp, donde se coordinan el pago y el retiro. No promete envíos, pagos online, plazos ni descuentos (hay un test que lo vigila).
- **Con una búsqueda activa** (`/?q=lana`, también desde el buscador del header) se salta la presentación y se muestran solo los resultados. Cambiar solo el orden mantiene todo.
- **Hay un `h1` por página:** el titular del héroe. Los títulos de sección son `h2` y los nombres de producto `h3` (antes `h5`, lo que salteaba niveles); el `h3` de la tarjeta conserva Inter. Las categorías usan `CategoryBanner`, que desde EH-56 comparte con el héroe la portada y `HeroVideo` (ver [Auditoría](auditoria.md)).
- **El botón "Ver catálogo" es un ancla** (`#catalogo`); la sección lleva `scroll-margin-top` para no quedar bajo el header fijo.
- **`Button` pasó a ser componente de cliente:** con `href` le pasa un `onClick` a `Link`, y eso falla si se usa desde un Server Component como el héroe (se vio recién en el navegador; tiene un test de regresión).

### El video y el LCP

La portada es una imagen y el video (6,3 MB hasta EH-55, hoy 1 MB) aparece encima con un fundido **1,5 s después de que la página termina de cargar**; con `prefers-reduced-motion` no se carga. Así la imagen (9 KB al pedirla a 50 de calidad, ver `images.qualities` en `next.config.ts`) es el LCP y el video no compite con nada de lo que cuenta. La reducción del video se hizo en [EH-55](https://matiasvaldez33.atlassian.net/browse/EH-55) (ver más abajo).

### Medición

Lighthouse móvil, 7 de diciembre de 2026, sobre `next build && next start`, página `/`:

| Caso                       | Rendimiento | Accesibilidad | LCP             | CLS   | TBT      |
| -------------------------- | ----------- | ------------- | --------------- | ----- | -------- |
| Antes (`main`, EH-49)      | 87          | 100           | 2,4–2,5 s       | 0,213 | 10 ms    |
| Primera versión de la home | 85–87       | 98            | 2,5–2,7 s       | 0,213 | 10–20 ms |
| **Final (EH-50)**          | **97**      | **100**       | **2,40–2,48 s** | **0** | 10 ms    |

Criterios del ticket: LCP < 2,5 s y CLS < 0,1. El margen del LCP es corto (3 corridas: 2,40; 2,47; 2,48 s). Lo que lo bajó, en orden de efecto:

1. **CLS 0,213 → 0:** todo el CLS era el footer: `loading.tsx` ocupaba 70 vh y el footer quedaba a la vista hasta que llegaba el contenido, más largo. Con `min-height: 100svh` el footer queda fuera de la pantalla mientras carga. (Es el arreglo mínimo; los estados de carga con altura reservada son de [EH-51](https://matiasvaldez33.atlassian.net/browse/EH-51).)
2. **Heading order (accesibilidad 98 → 100):** `h5` bajo un `h2` → `h3`.
3. **Menos bytes antes del LCP:** Lighthouse simula la red con todo lo que se pidió antes del LCP observado. El favicon `src/app/icon.png` pesaba 114 KB (512 px) y ahora 11 KB (192 px, mismo dibujo); los enlaces de categorías no se prefetchean solos; el video espera 1,5 s.

### Capturas

A 360, 768 y 1280 px (página completa, sin scroll horizontal en ninguno): [`capturas-eh-50/`](capturas-eh-50/).

## Qué se hace con Bootstrap

**Decisión: el JavaScript (`react-bootstrap`) salió en EH-48; el CSS (`bootstrap`) se mantiene solo de forma transitoria, sin que mande sobre el diseño, hasta que la última pantalla deje de usar sus clases (`btn`, `card*`, `list-group*`, `container`, `spinner-border`, `visually-hidden`: EH-50 a EH-54).** Al terminar esas pantallas se quita `bootstrap` de `package.json` junto con un reset propio mínimo (reemplazo del Reboot) y la regla heredada de botones.

| Parte de Bootstrap                                                                     | Hoy                                                | Destino                                                                                                    |
| -------------------------------------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Navbar, Nav y colapsable (`react-bootstrap`)                                           | **Retirado en EH-48**                              | Reemplazado por el header propio y el `Drawer`; `react-bootstrap` salió de `package.json`.                 |
| Reboot (`box-sizing`, márgenes y resets)                                               | Se conserva: las pantallas actuales dependen de él | Se reemplaza por un reset propio mínimo en EH-48, junto con el retiro del CSS.                             |
| Clases `btn`, `btn-primary`, `card*`, `container`, `spinner-border`, `visually-hidden` | Siguen en varias pantallas actuales                | Cada una pasa a `Button`, `Card`, `Container` y `Skeleton` cuando se rediseña su pantalla (EH-50 a EH-52). |
| Grilla, utilidades y JavaScript de Bootstrap                                           | No se usan                                         | —                                                                                                          |

Qué se hizo ya en esta tarea para que Bootstrap no contradiga a los tokens:

- Sus variables (`--bs-body-font-family`, `--bs-body-color`, `--bs-link-color`…) apuntan a los tokens, definidas en `tokens.css` (que se importa después del CSS de Bootstrap).
- `.btn-primary` toma marca, hover y presionado de los tokens.
- Los estilos globales de botones, enlaces, campos de formulario y encabezados salen de los tokens.
- El tema es **solo claro** (`color-scheme: light`): se quitó la variante oscura, que dejaba los fondos beige sobre un fondo `#242424` y no formaba parte de la paleta aprobada.

Alternativa descartada: importar solo parciales de Bootstrap con Sass. Suma una herramienta de compilación para algo que se retira en pocas tareas.

## Movimiento (EH-47)

Tarea [EH-47](https://matiasvaldez33.atlassian.net/browse/EH-47). Deja las utilidades comunes para animar y una regla única para quien prefiere menos movimiento. **No anima ninguna pantalla todavía**: cada pantalla las usa al rediseñarse (EH-48 a EH-54).

### Qué hay

| Pieza               | Dónde                                               | Para qué                                                                                                                                     |
| ------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `Reveal`            | `src/components/motion/Reveal.tsx`                  | Un bloque que aparece la primera vez que entra al viewport. `direction`: `up` (por defecto), `down`, `left`, `right`, `fade`; `delay` en ms. |
| `Stagger`           | `src/components/motion/Stagger.tsx`                 | Una lista que aparece elemento por elemento. `as` (contenedor), `itemAs` (envoltorio de cada hijo, por ejemplo `li`), `step` en ms.          |
| `useReducedMotion`  | `src/components/motion/useReducedMotion.ts`         | `true` si la persona pidió menos movimiento; se actualiza si lo cambia con la página abierta.                                                |
| Regla global de CSS | final de [`globals.css`](../../src/app/globals.css) | Con `prefers-reduced-motion: reduce` anula toda animación y transición del sitio.                                                            |

Duraciones y curvas salen de los tokens (`--duration-slow`, `--ease-out`, `--ease-emphasized`); no hay valores propios. Importación: `import { Reveal, Stagger } from "@/components/motion";`.

```tsx
import { Reveal, Stagger } from "@/components/motion";

<Reveal as="section" direction="up">
  <h2>Categorías</h2>
</Reveal>;

<Stagger as="ul" itemAs="li" step={60}>
  {categories.map((c) => (
    <CategoryLink key={c.slug} category={c} />
  ))}
</Stagger>;
```

### Cómo funciona `Reveal` y por qué así

- **El HTML llega visible.** El estado oculto se aplica recién al montar y **solo a lo que está debajo de la pantalla**. Así lo que se ve al cargar (el LCP incluido) nunca parte de `opacity: 0` y, sin JavaScript, la página se lee completa. Consecuencia: **no hace falta envolver lo que ya se ve al cargar** (héroe, imagen principal); no se animaría.
- **Una sola vez.** Un `IntersectionObserver` por elemento se desconecta al mostrarlo. Entra cuando el elemento asoma un 10 % dentro de la pantalla, para que el movimiento se vea.
- **Sin re-renders.** Escribe `data-reveal="hidden" | "shown"` directo en el DOM; los CSS Modules reaccionan a ese atributo.
- **Sin CLS.** Solo se animan `opacity` y `transform`.
- En `Stagger` la espera crece con la posición (`step` ms por elemento) y se acota a 8 pasos: en una lista de 40, los últimos aparecen juntos y no a los 2,4 s.

### Movimiento reducido

Hay dos capas, y ambas están cubiertas por tests:

1. **CSS global** (`globals.css`): anula `animation-*` y `transition-*` de todos los elementos, y también las de View Transitions. El cambio de estado se sigue viendo; solo deja de animarse. Los componentes de `ui/` ya apagaban sus propios giros y pulsos; esta regla cubre todo lo que se agregue después.
2. **JavaScript** (`useReducedMotion`): con la preferencia activa, `Reveal` y `Stagger` no ocultan nada ni crean el observador. Si la persona la activa con la página abierta, lo que estaba oculto se muestra.

### Decisión: no se instala `motion`

El ticket pedía instalar `motion` y medir su costo. Se midió (esbuild, minificado, sin React) y **no se adopta por ahora**:

| Forma de usarlo                         | JS nuevo (crudo / gzip) |
| --------------------------------------- | ----------------------- |
| `motion` completo                       | 150,6 KB / 53,9 KB      |
| `LazyMotion` + `domAnimation` + `m`     | 93,7 KB / 35,6 KB       |
| `Reveal` + `Stagger` propios (CSS + IO) | 1,7 KB / 0,7 KB         |

`/` ya pesa 226 KB gzip, y el rendimiento de partida es 88: sumar 36 KB (+16 %) para una aparición que se resuelve con CSS no se justifica. **Cuándo sí**: animaciones con salida coordinada, gestos o resortes (el panel lateral del mini-carrito, EH-49, es el candidato). Ahí se instala `motion`, se importa solo `LazyMotion` + `m` en ese componente (no en el layout) y se vuelve a medir.

### Decisión: View Transitions entre rutas, no por ahora

Se probó en `next dev` (Next 16.4 y React 19.3; `<ViewTransition>` funciona sin configuración, la bandera `experimental.viewTransition` ya no existe). Resultados:

- **Funciona sin romper la navegación ni el scroll**: la posición de scroll al llegar al detalle fue la misma con y sin transición.
- **Envolver el `{children}` del layout no dispara nada.** Hay que envolver el contenido de cada `page.tsx` (la guía de Next lo indica: los layouts persisten y no emiten enter/exit).
- Con `loading.tsx` en la ruta la navegación hace **dos** transiciones (el esqueleto y luego el contenido), de entre 0,3 y 1,3 s en desarrollo.
- Para que se vea bien el encabezado tiene que quedar fijo (`view-transition-name`) y el `NavBar` propio de EH-48 todavía no lo anota.
- Soporte parcial: Chromium 125+ y navegadores recientes de Safari y Firefox; sin soporte, simplemente no anima.

**Decisión:** no se adopta en esta tarea. Se reevalúa en [EH-56](https://matiasvaldez33.atlassian.net/browse/EH-56), cuando el encabezado nuevo ya exista y las pantallas tengan sus estados de carga definitivos. Lo dejado listo: la regla global de movimiento reducido ya cubre `::view-transition-*`, así que cuando se adopte no hay que volver a resolver la accesibilidad.

### Medición

Hecha el 7 de diciembre de 2026 sobre `next build && next start` local, Lighthouse móvil con 3 corridas, en `/`. "Con Stagger" es la grilla de productos de la home envuelta temporalmente en `Stagger` (no queda en el código).

| Caso                     | Rendimiento | LCP       | CLS   | TBT   | JS de `/` (crudo / gzip) |
| ------------------------ | ----------- | --------- | ----- | ----- | ------------------------ |
| Sin utilidades (`main`)  | 88          | 2,4–2,5 s | 0,201 | 10 ms | 732,9 KB / 226,4 KB      |
| Con `Stagger` en la home | 88          | 2,4–2,5 s | 0,201 | 10 ms | 734,6 KB / 227,1 KB      |

- **CLS idéntico (0,201)**: `Stagger` no agrega saltos de layout. El 0,2 de partida viene del héroe y es anterior a esta tarea (se aborda en [EH-55](https://matiasvaldez33.atlassian.net/browse/EH-55)).
- **Aumento de JS en `/`: +1,7 KB crudo, +0,7 KB gzip**, y solo en las rutas que usen `Reveal` o `Stagger`.
- La primera corrida de una medición dio 81 (LCP 3,5 s) y no se repitió en una segunda tanda completa; se tomó como ruido de la máquina. El FCP subió de 1,2 a 1,4 s sin cambiar el puntaje.

## Cómo agregar o cambiar un valor

1. ¿Ya hay un token? Usarlo. No se crean tokens de un solo uso: si un valor aparece una vez y no es parte de una escala, es una medida de ese componente.
2. Si falta, agregarlo en `src/styles/tokens.css` con un comentario de su uso y, si es color, su contraste.
3. Usarlo con `var(--…)` en el CSS Module o en `globals.css`. Revisar que no queden hex fuera de `tokens.css`:

```bash
grep -nE "#[0-9a-fA-F]{3,8}\b" src --include=*.css | grep -v tokens.css
```

## Medición

Hecha el 6 de diciembre de 2026 sobre `next build && next start` local, con Lighthouse en modo móvil (throttling simulado) y 3 corridas por caso, sobre `/`. Capturas antes y después a 360 y 1280 px de las 6 pantallas (inicio, categoría, detalle, carrito, checkout y nosotros) en [`capturas-eh-46/`](capturas-eh-46/).

| Caso                            | Rendimiento | LCP       | CLS | Accesibilidad | Buenas prácticas |
| ------------------------------- | ----------- | --------- | --- | ------------- | ---------------- |
| Antes (`main`)                  | 89          | 2,3 s     | 0,2 | 100           | 100              |
| Solo tokens y CSS (sin fuentes) | 89          | 2,3 s     | 0,2 | —             | —                |
| Tokens, CSS y fuentes           | 88          | 2,4–2,5 s | 0,2 | 100           | 100              |

El punto de diferencia viene del archivo de Inter (unos 48 KB) que entra en la simulación de red lenta; se confirmó midiendo el CSS solo (sin regresión). El LCP es la primera imagen de producto, que compite con el video de 6 MB del héroe: optimizarlo es la tarea [EH-55](https://matiasvaldez33.atlassian.net/browse/EH-55) y debería devolver con creces ese punto.

## Catálogo (EH-51)

Tarjeta, filtros, estados de carga y vacío del catálogo (`/` y `/category/[category]`).

- **`ProductCard`**: `Card` interactiva con imagen 4:3 (zoom de 1,06 al pasar el mouse), título de 2 líneas fijas, precio y botón "Agregar" de 1 unidad (abre el mini-carrito; `aria-label` con el nombre; deshabilitado sin stock). Todo el recuadro es un enlace al detalle (el `::after` del título se estira) y el botón queda por encima (`z-index`).
- **Stock**: `LOW_STOCK_THRESHOLD` (5) en `src/lib/config.ts` y `getStockStatus` en `src/lib/stock.ts`: "Últimas unidades" de 1 a 5, "Sin stock" con 0.
- **Movimiento reducido**: el zoom vive dentro de `@media (hover: hover) and (prefers-reduced-motion: no-preference)` (la regla global solo acorta transiciones: un `transform` igual se aplicaría) y `Stagger` no oculta nada. Hay un test que vigila la media query.
- **Filtros**: `CategoryChips` (enlaces; conservan `q` y `sort`; fila con scroll horizontal en mobile) y `CatalogToolbar` (buscador, orden y botón; el estado sigue en la URL y funciona sin JavaScript).
- **Carga**: `CatalogSkeleton` en los `loading.tsx` de `/` y de la categoría. Usa las mismas clases que la tarjeta (`ProductCardSkeleton`), el título reserva 2 líneas y la región mide al menos `100svh`. El detalle de producto sigue con `Loading`.
- **Entrada**: `ProductGrid` usa `Stagger`. Anima la primera vez que se ve y, como la grilla sigue montada, cambiar el orden no la repite.
- **Vacío y contador**: `EmptyState` con ilustración, mensaje, sugerencia y botones; `CatalogResults` muestra "12 productos" (o "3 resultados para «lana»") en una región `aria-live`.

### Medición (7 de diciembre de 2026)

`next build && next start` local, Lighthouse móvil, 3 corridas, sobre `main` y sobre esta rama en la misma máquina.

| Caso              | Rendimiento | LCP       | CLS | Accesibilidad |
| ----------------- | ----------- | --------- | --- | ------------- |
| `/` en `main`     | 97          | 2,4–2,5 s | 0   | —             |
| `/` con EH-51     | 97          | 2,5–2,6 s | 0   | 100           |
| `/category/hilos` | 91–97       | 2,6–3,4 s | 0   | 100           |

- **Sin CLS** al pasar del esqueleto al contenido, en la home y en la categoría.
- **LCP de `/`: +0,1 s** respecto de `main`. Es el costo de las tarjetas nuevas (alrededor de 15 KB antes del LCP: HTML +5, JS +5, CSS +2,5); el desglose del LCP no cambia. Queda por encima de los 2,5 s que se medían en EH-50.
- `/category/hilos` oscila entre 2,6 y 3,4 s de LCP de una corrida a otra (el banner de video está en esa página desde antes); no se midió `main` en esa ruta.
- Lighthouse marcó `heading-order` en la categoría (h1 → h3 de las tarjetas): se agregó un `h2` oculto "Productos" y la accesibilidad pasó de 98 a 100.
- Capturas a 360, 768 y 1280 px de `/` y `/category/hilos` en [`capturas-eh-51/`](capturas-eh-51/).

## Detalle de producto (EH-52)

`/item/[id]`: migas, imagen con zoom, compra fija, relacionados y confirmación al agregar.

- **Estructura**: `ProductDetail` (servidor) arma dos columnas desde 768 px con `ProductBreadcrumbs`, `ProductGallery`, el bloque de compra (`h1`, precio, `StockIndicator`, descripción y `AddToCart`) y `RelatedProducts`. El bloque de compra es `position: sticky` solo desde 768 px.
- **Relacionados**: `getRelatedProducts` (`src/lib/products.ts`): misma categoría, sin el producto actual, más recientes primero (desempate por título), tope `RELATED_PRODUCTS_LIMIT` (4). Con 0 resultados la sección no se muestra.
- **Zoom**: `ProductGallery` es un botón (`aria-pressed`) con zoom de 1,8 al pasar el mouse (sigue al puntero) y de 2 al tocar o con Enter/Espacio. Con `prefers-reduced-motion` se renderiza solo la imagen, sin botón. El botón lleva `ui-button` para salir de la regla heredada de `button` en `globals.css` (que fuerza el fondo con `!important`).
- **Barra fija de mobile** (`AddToCart`, `data-purchase-bar`): precio y "Agregar" con la cantidad elegida; se oculta desde 768 px. Para no tapar nada, `globals.css` (`body:has([data-purchase-bar])`, solo bajo 768 px) sube el botón de WhatsApp por encima de la barra y deja bajo el footer la altura de la barra. El `loading.tsx` del detalle lleva el mismo marcador (oculto) para que WhatsApp no salte hacia arriba al llegar el contenido: sin él había un CLS de 0,007.
- **Confirmación**: al agregar, el botón dice "¡Agregado!" (en verde) durante 1,8 s, con una animación breve solo sin movimiento reducido, y una región `role="status"` lo anuncia.
- `ItemCount` ahora puede avisar la cantidad (`onQuantityChange`), mostrar la confirmación (`added`) y ocultar su aviso de "Sin stock" (el detalle ya tiene el indicador). Se quitó de `globals.css` el CSS del detalle viejo (`.detail*`, `.addButton`, `.sinStock`).

### Medición (7 de diciembre de 2026)

`next build && next start` local, Lighthouse móvil, 3 corridas, sobre `main` y sobre esta rama en la misma máquina, en `/item/<id>`.

| Caso                   | Rendimiento | LCP       | CLS   | Accesibilidad | SEO |
| ---------------------- | ----------- | --------- | ----- | ------------- | --- |
| `main`                 | 98          | 2,4 s     | 0     | 100           | 92  |
| EH-52                  | 94          | 3,0–3,1 s | 0     | 100           | 92  |
| EH-52 (primer intento) | 94          | 3,0–3,1 s | 0,007 | 100           | 92  |

- **El LCP pasó de 2,4 a 3,0 s porque cambió el elemento LCP**: en `main` era el logo del encabezado (llega con el primer HTML) y ahora es el título `h1`, que es más grande y llega con el contenido, después de la consulta a la base. Las ilustraciones SVG no cuentan como LCP en Chrome. Se descartó la fuente (probado con el título en Inter: igual 3,0–3,1 s) y los prefetch de las migas (se les quitó `prefetch`; sin cambio). En el navegador el título se pinta a unos 400 ms.
- **CLS 0**: el 0,007 del primer intento era el botón de WhatsApp subiendo 72 px al llegar el contenido; se resolvió con el marcador del `loading.tsx`.
- SEO 92 en ambos: Lighthouse no encuentra `meta description` en el detalle (anterior a esta tarea; la metadata se emite después del cuerpo). Queda para [EH-56](https://matiasvaldez33.atlassian.net/browse/EH-56).
- Capturas a 360, 768 y 1280 px en [`capturas-eh-52/`](capturas-eh-52/), con la barra fija y el final de la página en 360 px.

## Carrito y checkout (EH-53)

`/cart`, `/checkout` y `/checkout/success`. La Server Action `createOrder` y `orderInputSchema` **no cambiaron**: el formulario valida en el cliente con el mismo esquema, así que los mensajes salen de una sola fuente.

- **Carrito** (`CartView`): lista de tarjetas y `aside` con el resumen (`position: sticky` solo desde 768 px, dentro de ese `@media`). Cada fila entra con `row-enter` y sale con `row-exit` más el plegado de la fila (`grid-template-rows` 1fr → 0fr). Al tocar eliminar la fila queda `data-leaving` e `inert`, y el producto se quita del carrito recién al terminar la animación (`animationend`, con un plazo de respaldo de 600 ms por si el navegador no la avisa). Con `prefers-reduced-motion` se quita al instante (`useReducedMotion`) y el CSS no declara ninguna animación fuera de `@media (prefers-reduced-motion: no-preference)`. Al quitar, el foco pasa al título.
- **Checkout** (`CheckoutForm`, `CheckoutField`, `CheckoutSummary`): dos columnas desde 768 px (el resumen está primero en el HTML para que en mobile quede arriba y pasa a la derecha con la grilla). Un campo muestra su error o su "correcto" cuando se tocó (al salir) o se intentó enviar; después se actualiza en vivo. El estado se comunica con color, ícono y texto (`aria-invalid` + `aria-describedby`). Al enviar con errores el foco va al primer campo inválido. Los errores que devuelve el servidor se quitan al editar ese campo. En mobile el detalle del resumen se pliega (botón con `aria-expanded`, detalle con `visibility: hidden` mientras está cerrado); el total siempre se ve.
- **Confirmación**: tilde que se dibuja (`stroke-dashoffset`), número de orden en una pastilla y el botón de WhatsApp en verde (`--color-whatsapp`) sobre un bloque destacado. Todo en CSS, sin JavaScript.
- **Decisión: no se instala `motion`.** El ticket sugería `AnimatePresence`, pero la salida coordinada de una lista se resuelve con CSS y 25 líneas de JavaScript (ver "Decisión: no se instala `motion`" en EH-47): la librería sumaría unos 36 KB gzip a `/cart` y `/checkout`. Si más adelante hace falta orquestar animaciones más complejas, se reevalúa.
- Se quitó de `globals.css` el CSS viejo del carrito y el checkout (`.articuloCarrito`, `.cartActions`, `.carritoFinalizar`, `.checkout*`, `.orderSummary`, etc.).
- Capturas a 360, 768 y 1280 px en [`capturas-eh-53/`](capturas-eh-53/): carrito, checkout (con un campo en error y otro correcto), confirmación, y además el carrito vacío y el resumen abierto en 360 px.

## Footer, Nosotros y 404 (EH-54)

- **Horarios como datos** (`src/lib/config.ts`): `STORE_INFO.hours` pasó de texto a grupos `{ label, days, ranges }` (`days` con los números de `Date.getDay()`, `ranges` con `{ start, end }` en "HH:MM", vacío = cerrado). `STORE_INFO.closedDates` lista los feriados (`AAAA-MM-DD`), con ejemplos que el dueño tiene que completar: **el indicador no conoce los feriados por su cuenta**. Los datos del local siguen siendo ficticios.
- **Lógica** (`src/lib/store-hours.ts`, con tests): `getStoreStatus(now)` devuelve `{ open, label, detail }` ("Abierto ahora · Cierra a las 13:00", "Cerrado · Abre mañana a las 9:00" o "… el lunes …"). Usa `Intl.DateTimeFormat` con `America/Argentina/Buenos_Aires` (UTC−3, sin horario de verano), así que da lo mismo la zona de quien mira. La hora de cierre no cuenta como abierto. `formatRanges` escribe las franjas como antes ("9:00 a 13:00 y de 16:00 a 20:00").
- **Se calcula en el navegador** (`src/components/store/`): `/nosotros` y el footer se generan en el build y la hora quedaría vieja. `useStoreMinute` usa `useSyncExternalStore` con `null` como valor de servidor: el HTML llega sin hora (el `<p>` reserva su alto para no mover la página) y recién al hidratar aparece el estado, que se actualiza solo al cambiar el minuto. `StoreStatus` es el indicador; `StoreHours` la lista de horarios con la insignia "Hoy".
- **Footer** (`Footer.module.css`): 1 columna en celular, 2 desde 576 px y 4 desde 992 px. Los títulos de columna son `h2` con la fuente del cuerpo, para que el pie no haga descargar Fraunces en las páginas que no la usan. Se quitó el CSS viejo (`.siteFooter*`) de `globals.css`.
- **Nosotros** (`page.module.css`): título y bajada sin animar (se ven al cargar); las secciones usan `Reveal` y las categorías `Stagger`. Dirección, horarios y mapa en tarjetas; el mapa va en dos columnas desde 992 px. Se quitó el CSS viejo (`.about*`).
- **404** (`not-found.module.css`): ilustración SVG decorativa (`aria-hidden`): el hilo se dibuja con `stroke-dashoffset` y la aguja se mece, todo dentro de `@media (prefers-reduced-motion: no-preference)`; sin ella el hilo queda completo y quieto (hay un test que lo vigila). Se quitó el CSS viejo (`.notFound*`).
- **Tests de CSS**: el helper `src/test/css.ts` (`readCss`, `withoutMedia`) reemplaza las copias que había.

### Medición (9 de diciembre de 2026)

`next build && next start` local, Lighthouse móvil, 3 corridas.

| Página                  | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP       | CLS |
| ----------------------- | ----------- | ------------- | ---------------- | --- | --------- | --- |
| `/nosotros` (EH-54)     | 90–100      | 100           | 100              | 100 | 1,4–3,3 s | 0   |
| `/` (EH-54)             | 94–97       | 100           | 100              | 100 | 2,5–3,0 s | 0   |
| `/` (`main`, mismo día) | 95–97       | —             | —                | —   | 2,4–2,9 s | 0   |

- **Criterio cumplido**: en `/nosotros` Accesibilidad y Buenas prácticas dan 100 (el mínimo pedido era 95), incluso con el mapa de Google Maps.
- **JS de `/`: +3,8 KB crudo / +1,8 KB gzip** (606,9 → 610,7 KB crudo): el indicador, la lista de horarios y la lógica de horarios viajan en todas las páginas porque están en el footer. Dentro del ruido de rendimiento de la máquina (el LCP de `/` oscila 2,4–3,0 s también en `main`).
- Capturas a 360, 768 y 1280 px en [`capturas-eh-54/`](capturas-eh-54/): Nosotros, 404, Nosotros cerrado a 360 px y el footer en la home. A 768 px el mapa sale en blanco en la captura porque el `iframe` es de carga diferida; en el navegador carga al llegar.

## Media (EH-55)

- **Video del héroe** (`public/videos/lanas2.mp4`, también lo usa el banner de las categorías): de 1920×1080 con audio, 6,3 MB, a **720p sin audio, 1,0 MB** (H.264 _high_, CRF 24, `+faststart`). El video está `muted` y de fondo, así que el audio sobraba. A CRF 22 pesaba 1,3 MB y a 26, 0,8 MB; a 24 no se nota la diferencia contra el original bajo el velo del héroe. Se mantuvo el nombre del archivo.
  ```
  ffmpeg -i lanas2.mp4 -an -vf scale=-2:720 -c:v libx264 -profile:v high -preset slow -crf 24 -maxrate 1400k -bufsize 2800k -pix_fmt yuv420p -movflags +faststart lanas2-nuevo.mp4
  ```
  No se agregó `poster` ni `preload="metadata"`: la portada ya es la imagen `hero-poster.jpg` que está debajo (EH-50) y el video recién se monta 1,5 s después de la carga, así que un `poster` sería otra descarga de 78 KB sin función.
- **`ProductImage`** ya usaba `next/image` con `sizes` por contexto (tarjeta, galería) y el fallback a `fallback.svg`, y las tarjetas ya muestran el rosado de marca (`--color-surface-tint`) mientras carga; no hizo falta tocarlo. Los SVG se sirven sin pasar por el optimizador de Next (son vectores de 1 KB).
- **Ilustraciones nuevas** (`public/images/products/<categoría>.svg` y `fallback.svg`): mismo estilo para las ocho, planas y sin contorno, con un círculo de fondo (`#f3d9e2`), sombra suave en el piso y los colores de la marca (burdeos, rosas y el dorado del acento) en vez del trazo oscuro de antes. Son **4:3** (`viewBox="0 0 400 300"`) como el recuadro de `ProductCard`, así `object-fit: cover` no recorta; las miniaturas cuadradas del carrito recortan los costados, por eso lo importante va en el centro. El fondo es `#fbf1f4` (el token `--color-surface-tint`): en la galería (`object-fit: contain`) no quedan franjas. `CategoryGrid` reserva 160×120 para no mover la página al cargar y muestra la imagen hasta 10 rem. [Antes y después](capturas-eh-55/ilustraciones-antes-despues.png).
- **Presupuesto con test** (`src/components/products/media.test.ts`): el video pesa menos de 1,5 MB, la portada menos de 100 KB, y cada SVG es 4:3, tiene `aria-label`, pesa menos de 4 KB, no carga nada externo y usa el fondo de marca.
- **Fotos reales**: el negocio está en parate y los datos siguen siendo ficticios, así que el ticket se cierra con las ilustraciones. Cuando haya fotos: JPG o WebP, cuadradas o 4:3, de al menos 1200 px de lado largo, con nombre en minúsculas sin acentos (`hilo-encerado.jpg`) en `public/images/products/`; se cambia `imageUrl` en `src/db/seed/products.json` y se corre `npm run db:seed` en `dev` y en producción (lo corre el dueño o se confirma antes). `next/image` las redimensiona y comprime solo.

### Medición (9 de diciembre de 2026)

`next build && next start` local, Lighthouse móvil, 3 corridas.

| Página            | Peso total | Media (video) | Rendimiento | Accesibilidad | Buenas prácticas | LCP       | CLS |
| ----------------- | ---------- | ------------- | ----------- | ------------- | ---------------- | --------- | --- |
| `/` antes         | 6684 KB    | 6332 KB       | 95–97       | —             | —                | 2,5–2,7 s | 0   |
| `/` después       | 1398 KB    | 1048 KB       | 94–97       | 100           | 100              | 2,5–2,9 s | 0   |
| `/category/hilos` | 1388 KB    | 1048 KB       | 92–97       | 100           | 100              | 2,4–3,3 s | 0   |

El peso de `/` baja **79 %** (−5,3 MB). El rendimiento ya estaba por encima del 89 que pedía el ticket porque desde EH-50 el video no compite con el LCP (se pide 1,5 s después de la carga); el beneficio es sobre todo para el ancho de banda real del usuario, que Lighthouse no simula tan bien. El LCP oscila ±0,4 s entre corridas, igual que antes.

## Auditoría (EH-56)

Informe completo en [`auditoria.md`](auditoria.md): Lighthouse de las 6 páginas, contraste, teclado, movimiento reducido y responsive. Cambios que afectan al sistema:

- **El carrito y el checkout reservan el alto de la pantalla** (`min-height: calc(100svh - var(--header-height))` en `.page`) y renderizan el `main` mientras leen `localStorage`: el footer es más alto que una pantalla en celular y saltaba al llegar el contenido (CLS 0,4–0,5). Una pantalla que muestre contenido que solo se conoce en el navegador debe reservar su lugar así, nunca devolver `null`.
- **`CategoryBanner`** usa `Image` de portada con prioridad + `HeroVideo` (video diferido y sin montar con movimiento reducido). El CSS viejo (`.greetingContainer`, `.greeting`, `.video`, `.pageCover`) salió de `globals.css`.
- **Zod no viaja en el JavaScript de todas las páginas**: `cartStorage` valida a mano lo guardado en `localStorage` (−29 KB gzip). En el cliente, Zod queda solo en el checkout. Antes de importar una librería en el `layout` o en `CartProvider`, medir su peso.

## Pendientes que quedan en otras tareas

- Las alertas de Toastify (`AddToCart.tsx`) tienen el degradé de marca como hex en JavaScript: se pasan a tokens al rediseñarlas.
- `prefers-reduced-motion` global y las utilidades de animación: EH-47.
- Quitar el CSS de Bootstrap y el estilo heredado de botones: al terminar las pantallas (EH-50 a EH-54). `react-bootstrap` ya se retiró en EH-48.

# Auditoría de accesibilidad, rendimiento y regresión del rediseño

Documento de la tarea [EH-56](https://matiasvaldez33.atlassian.net/browse/EH-56), parte de la épica [EH-44](https://matiasvaldez33.atlassian.net/browse/EH-44). Se hizo con todas las pantallas ya rediseñadas (EH-50 a EH-55), el 9 de diciembre de 2026. Primero se midió `main` tal como quedó, después se corrigió lo que apareció y se volvió a medir.

## Resumen

| Criterio de aceptación                                              | Resultado                                                                                                      |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Lighthouse mobile en `/`: Accesibilidad ≥ 95, Buenas prácticas ≥ 95 | **100 y 100**                                                                                                  |
| Lighthouse mobile en `/`: Rendimiento ≥ 85 y CLS < 0,1              | **95–97 y CLS 0** (la línea base era 88 y CLS 0,2; el CLS de 0,2 ya se había arreglado en EH-50)               |
| Sin scroll horizontal a 360 px en todas las páginas                 | **Cumplido**, también a 768 y 1280 px y con productos en el carrito                                            |
| Todo el flujo funciona con teclado y con `prefers-reduced-motion`   | **Cumplido** (ver [Teclado](#teclado-y-aria) y [Movimiento reducido](#movimiento-reducido))                    |
| `lint`, `typecheck`, `format:check`, `test` y `build` pasan         | **Cumplido**                                                                                                   |
| Prueba en un iPhone (Safari)                                        | **Pendiente del dueño** (no se puede cubrir desde acá; ver [Pendiente](#pendiente-prueba-en-un-iphone-safari)) |

La auditoría encontró **tres problemas reales** que los tests no veían y que no estaban en el criterio de la home: el CLS de `/cart` y `/checkout` (0,4–0,5), el video como LCP de las categorías (3,3 s) y 29 KB de JavaScript de más en todas las páginas. Los tres están corregidos.

## Cómo se midió

`npm run build` + `npx next start -p 3100`, Lighthouse 13 en modo móvil (emulación de Moto G, red 4G lenta simulada), 3 corridas por página, sobre la misma máquina y el mismo día. Las rutas son las del ticket: `/`, `/category/hilos`, `/item/<id>`, `/cart`, `/checkout` y `/nosotros`. `/cart` y `/checkout` se midieron con el carrito vacío (es lo que ve Lighthouse; el estado con productos se recorrió aparte, ver abajo).

```powershell
npm.cmd run build
npx next start -p 3100
npx lighthouse http://localhost:3100/ --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=lh.json --chrome-flags="--headless=new"
```

El puntaje de Rendimiento oscila 2–3 puntos entre corridas (el LCP ±0,3 s); por eso se informan rangos. **El INP no se puede medir en laboratorio** (necesita interacciones reales); se usa el _Total Blocking Time_ como aproximación, y está entre 20 y 76 ms en todas las páginas (el umbral "bueno" de Lighthouse es 200 ms).

Las demás comprobaciones se hicieron con Chrome real controlado por el protocolo de depuración (`Emulation.setDeviceMetricsOverride`, `Input.dispatchKeyEvent`, `Emulation.setEmulatedMedia`), sin dependencias nuevas: ancho de documento a 360, 768 y 1280 px, recorrido con `Tab` midiendo el estilo calculado del elemento enfocado, y `prefers-reduced-motion: reduce` con `document.getAnimations()`.

## Resultados de Lighthouse (antes y después)

| Página            | Rendimiento (antes → después) | Accesibilidad | Buenas prácticas | SEO            | LCP (antes → después)                    | CLS (antes → después) | Peso (antes → después) |
| ----------------- | ----------------------------- | ------------- | ---------------- | -------------- | ---------------------------------------- | --------------------- | ---------------------- |
| `/`               | 96–97 → 95–97                 | 100           | 100              | 100            | 2,5 → 2,4–2,8 s                          | 0 → 0                 | 1398 → 1369 KB         |
| `/category/hilos` | **91–92 → 95–97**             | 100           | 100              | 100            | **3,3 → 2,5–2,9 s**                      | 0 → 0                 | 1387 → 1367 KB         |
| `/item/<id>`      | 97 → 95–98                    | 100           | 100              | 92 (ver abajo) | 2,4 → 2,3–2,8 s                          | 0 → 0                 | 332 → 303 KB           |
| `/cart`           | **79–81 → 100**               | 100           | 100              | 66 (`noindex`) | 1,4 → 1,4 s                              | **0,40–0,47 → 0**     | 327 → 298 KB           |
| `/checkout`       | **71–83 → 92**                | 100           | 100              | 66 (`noindex`) | 1,4–3,2 → 3,3 s                          | **0,33–0,55 → 0**     | 328 → 328 KB           |
| `/nosotros`       | 100 → 91–100                  | 100           | 100              | 100            | 1,4 s (ruido en una corrida con el mapa) | 0 → 0                 | 824 → 793 KB           |

- **Accesibilidad 100 y Buenas prácticas 100 en las 6 páginas**, antes y después.
- **SEO 66 en `/cart` y `/checkout`** es a propósito: `is-crawlable` falla porque las dos páginas llevan `noindex` (no tienen que aparecer en buscadores).
- **SEO 92 en `/item/<id>`**: Lighthouse no encuentra la `meta description`, pero **sí existe**. Next 16 transmite los metadatos de las páginas dinámicas dentro del `<body>` (_streaming metadata_) para no demorar la primera respuesta, y Lighthouse solo mira el `<head>`. Googlebot ejecuta JavaScript y los lee (la documentación de Next lo verifica), y los bots que no ejecutan JavaScript (`facebookexternalhit` y similares) reciben los metadatos en el `<head>`. Forzar metadatos bloqueantes (`htmlLimitedBots: /.*/`) subiría el puntaje a 100 a costa de retrasar el primer byte de todas las fichas, así que **no se cambió**.
- El LCP de `/checkout` (3,3 s) es el mensaje de "carrito vacío" que aparece al hidratar: el carrito vive en `localStorage`, así que el contenido depende de que el JavaScript (190 KB gzip, con Zod para validar el formulario) termine de ejecutarse. Con el puntaje en 92 y CLS 0 se dejó como está.

## Problemas encontrados y corregidos

### 1. CLS de 0,4–0,5 en `/cart` y `/checkout`

**Causa.** `CartView` y `CheckoutForm` devolvían `null` hasta leer el carrito de `localStorage`. Sin `main`, el footer (de más de 1100 px de alto en celular) quedaba pegado al header y saltaba hacia abajo cuando aparecía el contenido. `flex: 1` no alcanzaba para reservar el lugar porque el footer ya es más alto que la pantalla.

**Arreglo.** Mientras se lee el carrito se renderiza el `main` (con `aria-busy="true"`) y `.page` tiene `min-height: calc(100svh - var(--header-height))`: el footer empieza fuera de la vista en los tres estados (cargando, vacío y con productos) y no salta. Es la misma técnica que EH-50 usó en `loading.tsx`.

**Tests de regresión** (fallan sin el arreglo): `src/components/cart/prerender.test.tsx` renderiza en el servidor (el estado que ve el primer pintado) y comprueba que el `main` está y que no se muestra "Tu carrito está vacío"; `CartCheckout.css.test.ts` vigila el `min-height`.

### 2. El video del banner de categorías era el LCP (3,3 s) y no respetaba `prefers-reduced-motion`

`CategoryBanner` era lo único que EH-51 dejó sin rediseñar: un `<video autoplay>` que se pedía con la página (1 MB), se reproducía siempre (incluso con movimiento reducido) y, al pintar su primer cuadro, pasaba a ser el elemento LCP. Además el saludo era blanco sobre el video, sin fondo propio: sin video quedaba invisible.

Ahora usa lo mismo que el héroe de la home: portada (`hero-poster.jpg`, pedida con prioridad, es el LCP) + `HeroVideo`, que monta el video 1,5 s después de la carga y **no lo monta con movimiento reducido**, sobre un fondo de marca con velo para que el saludo se lea siempre (contraste blanco sobre bordó 12:1). `CategoryBanner.module.css` reemplaza al CSS global viejo (`.greetingContainer`, `.greeting`, `.video`, `.pageCover`, que se eliminó de `globals.css`).

Resultado: rendimiento 91–92 → 95–97 y LCP 3,3 → 2,5–2,9 s. Esto resuelve el pendiente de EH-51 sobre la oscilación de `/category/hilos` (2,6–3,4 s): **era el video**.

### 2 bis. Pendientes que dejó EH-51

- **LCP de `/` +0,1 s respecto de antes de EH-51** (2,5–2,6 s contra 2,4–2,5 s): con el cambio de abajo la home queda en **2,4–2,5 s** en la mayoría de las corridas, es decir recuperado; no hace falta más trabajo.

### 3. 29 KB de JavaScript de más en todas las páginas

`CartProvider` está en el `layout`, y `cartStorage` importaba el esquema de Zod solo para validar lo que hay en `localStorage`: Zod (~30 KB gzip) viajaba en **todas** las páginas, aunque solo el checkout lo necesita. Ahora `parseStoredCart` valida a mano las mismas reglas (campos, tipos, rango, `imageUrl` solo local, sin repetidos, máximo 200) y se eliminaron `src/lib/validation/cart.ts` y su test; los casos del test pasaron a `cartStorage.test.ts` (con más combinaciones). La regla del proyecto sobre Zod aplica a lo que **recibe el servidor**, y eso no cambia: el servidor sigue validando con Zod y recalculando precios y stock al crear la orden.

|                                  | Antes           | Después             |
| -------------------------------- | --------------- | ------------------- |
| JavaScript de `/` (crudo / gzip) | 611 KB / 188 KB | **508 KB / 159 KB** |
| Cambio                           |                 | −103 KB / −29 KB    |

### Se evaluó y no se hizo

- **`next/dynamic` para el drawer.** El panel del mini-carrito ya difiere lo costoso (no dibuja su contenido hasta la primera apertura). Partirlo en otro _chunk_ ahorraría unos pocos KB y haría esperar una descarga justo al abrirlo (el panel se anima en 300 ms). El grueso del ahorro estaba en Zod.
- **Carga diferida de `motion`.** No hay librería de animación: `Reveal` y `Stagger` usan `IntersectionObserver` y CSS (decisión de EH-47, ver `sistema-de-diseno.md`).
- **Retirar el CSS de Bootstrap** (227 KB crudos, **31 KB gzip**, bloqueaba el renderizado): se hizo aparte, en EH-58 (ver [Retiro de Bootstrap](#retiro-de-bootstrap-eh-58)).
- Del CSS de `globals.css` se eliminó lo que no tenía quien lo usara: el banner viejo y las reglas `.emptyState a` y `.emptyState a.btn` (no hay enlaces dentro de ese bloque). El resto de lo que quedaba (`.loading`, `.emptyState`, el contador de unidades, `.btn-primary`) se migró a CSS Modules en EH-58.

## Accesibilidad

### Contraste (WCAG AA)

Calculado con la fórmula de WCAG sobre los tokens de `tokens.css`; Lighthouse (axe) no reportó fallos de contraste en ninguna de las 6 páginas.

| Combinación                                             | Relación                                 | Nivel |
| ------------------------------------------------------- | ---------------------------------------- | ----- |
| Texto `#2A1A20` sobre fondo / tarjeta / rosado          | 15,4 / 16,6 / 15,0                       | AAA   |
| Texto de apoyo `#6B5560` sobre fondo / tarjeta / rosado | 6,3 / 6,8 / 6,1                          | AA    |
| Marca `#72002E` sobre fondo / tarjeta / rosado          | 11,1 / 12,0 / 10,8                       | AAA   |
| Blanco sobre marca (botones, banner)                    | 12,0                                     | AAA   |
| Texto oscuro sobre acento `#C98B2B`                     | 5,7                                      | AA    |
| Éxito / error / aviso sobre su fondo suave              | 5,5 / 6,3 / 6,7                          | AA    |
| Blanco sobre verde de WhatsApp `#008000`                | 5,1                                      | AA    |
| Anillo de foco (marca) sobre fondo                      | 11,1 (mínimo pedido para componentes: 3) | AAA   |

Los bordes de campos usan la marca completa (`--color-border-strong`, 12:1), no el borde tenue de 25 %, que solo se usa en divisores decorativos.

### Teclado y aria

Recorrido con `Tab` en 7 páginas (las 6 del ticket y la 404) a 360 y 1280 px, leyendo el estilo calculado de cada elemento enfocado:

- **0 controles sin indicador de foco** (anillo de 3 px de marca con 2 px de separación; en el héroe y el banner, blanco). La única excepción es el `iframe` del mapa de Nosotros, cuyo foco lo dibuja el navegador.
- **0 controles enfocables ocultos o fuera de pantalla.**
- **Orden lógico**: sigue el del DOM (header, contenido, footer, botón de WhatsApp al final); los únicos "saltos hacia arriba" son el paso del último enlace del footer al botón flotante de WhatsApp (que está al final del `body` a propósito) y el cambio entre columnas del footer.
- **Mini-carrito con solo teclado** (en 360 px): `Enter` en "Agregar al carrito" abre el panel, el foco entra a "Cerrar", 14 pulsaciones de `Tab` no sacan el foco del panel, `Esc` lo cierra y el foco vuelve al botón que lo abrió. El panel es un `role="dialog"` con `aria-modal` y nombre ("Tu carrito"); cerrado queda con `visibility: hidden`.
- **Carrito**: `Espacio` sobre "+" suma una unidad y el foco queda en el botón.
- **Checkout**: enviar el formulario vacío con `Enter` marca los campos con `aria-invalid`, enlaza cada mensaje con `aria-describedby` y mueve el foco al primer campo con error (`phone`).
- Lighthouse: **0 fallos** en las auditorías automáticas de accesibilidad (`aria-*`, nombres accesibles, `lang`, jerarquía de títulos, tamaño de objetivos táctiles) en las 6 páginas.

### Movimiento reducido

Con `prefers-reduced-motion: reduce` emulado se recorrieron las 7 páginas a 360 px haciendo scroll hasta el final: **0 animaciones o transiciones en curso, 0 videos en la página, 0 elementos de `Reveal` ocultos y `scroll-behavior: auto`**. La regla global de `globals.css` (con su test) anula animaciones y transiciones; el video del héroe y el del banner no se montan; el zoom de la galería no se activa; el contador, el carrito y la 404 quedan quietos.

## Responsive

Ancho del documento contra el ancho de la ventana (`scrollWidth` frente a `clientWidth`), con la página recorrida hasta el final: **sin scroll horizontal** en `/`, `/category/hilos`, `/item/<id>`, `/cart`, `/checkout`, `/nosotros` y la 404 a **360, 768 y 1280 px**, y también en `/`, `/cart` y `/checkout` con un producto en el carrito. Capturas de lo que cambió en [`capturas-eh-56/`](capturas-eh-56/): banner de categoría (con y sin movimiento reducido) y carrito vacío.

## Pendiente: prueba en un iPhone (Safari)

No se puede cubrir desde acá. Lo que conviene mirar en un iPhone real (Safari):

1. La home: el héroe con la portada y, 1,5 s después, el video de fondo (Safari es estricto con la reproducción automática; tiene que verse la portada si no arranca).
2. Una categoría: el banner con el saludo legible sobre la portada.
3. Agregar un producto: el mini-carrito se abre, no deja scroll por detrás y se cierra tocando el fondo.
4. El detalle en celular: la barra de compra fija abajo no tapa el botón de WhatsApp ni el footer (usa `svh` y `:has()`).
5. El checkout: el teclado numérico del teléfono y que el campo enfocado no quede tapado por el teclado.
6. La altura de pantalla: `100svh` en `/cart` y `/checkout`, con la barra de direcciones de Safari que se achica al desplazar.

## Retiro de Bootstrap (EH-58)

Se quitó el CSS de Bootstrap (227 KB crudos, 31 KB gzip, bloqueante), junto con la dependencia, las variables `--bs-*` y la regla heredada `button:not(.ui-button)`. Reemplazos y reglas nuevas en [`sistema-de-diseno.md`](sistema-de-diseno.md#qué-se-hizo-con-bootstrap).

**Revisión visual.** Se capturaron las pantallas a 360, 768 y 1280 px antes y después ([`capturas-eh-58/`](capturas-eh-58/): `antes-*` y `despues-*`: inicio, categoría, detalle, carrito vacío y con productos, mini-carrito, checkout, nosotros, 404, menú móvil y la página de error) y se compararon además caja por caja (posición, tamaño, tipografía, márgenes, rellenos y colores de unos 5400 elementos). Salieron tres diferencias no buscadas, las tres corregidas:

1. **Las tarjetas de producto perdían su radio y su sombra** (`Card` y `ProductCard` definían `.card` con la misma especificidad y, sin Bootstrap, el orden de los CSS cambió). Se resolvió con `:where()` en la base de `Card`.
2. **Las tarjetas de categoría perdían 16 px de relleno inferior** (el mismo problema con `padding-none`).
3. **El contador de unidades** quedaba 1 px más alto por un `min-height` que se había agregado de más.

Sin diferencias de caja o de estilo en el resto, salvo las buscadas: los botones del contador (hoy en un módulo propio), la página de error (ahora con `Button`) y el texto solo para lectores. Las capturas completas pueden mostrar ruido de 1–2 px (carga del mapa, imágenes diferidas): por eso la comparación decisiva es la de cajas.

**Lighthouse móvil** (`npm run build` + `next start`, 3 corridas por página):

| Página            | Rendimiento (antes → después) | Accesibilidad | Buenas prácticas | CLS | LCP (antes → después) | Peso (antes → después) |
| ----------------- | ----------------------------- | ------------- | ---------------- | --- | --------------------- | ---------------------- |
| `/`               | 95–97 → **99**                | 100           | 100              | 0   | 2,4–2,8 → 2,2 s       | 1369 → 1338 KB         |
| `/category/hilos` | 95–97 → **99**                | 100           | 100              | 0   | 2,5–2,9 → 2,0–2,1 s   | 1367 → 1337 KB         |
| `/item/<id>`      | 95–98 → 96–99                 | 100           | 100              | 0   | 2,3–2,8 → 2,2–2,7 s   | 303 → 273 KB           |
| `/cart`           | 100 → 100                     | 100           | 100              | 0   | 1,4 → 1,1 s           | 298 → 264 KB           |
| `/checkout`       | 92 → 94                       | 100           | 100              | 0   | 3,3 → 3,1 s           | 328 → 297 KB           |
| `/nosotros`       | 91–100 → 100                  | 100           | 100              | 0   | 1,4 → 0,9 s           | 793 → 762 KB           |

Sin regresiones: Accesibilidad y Buenas prácticas siguen en 100 y el CLS en 0; el peso baja unos 30 KB en todas las páginas. SEO queda igual que antes (66 en `/cart` y `/checkout` por el `noindex` a propósito; 92 en el detalle por la descripción).

**Sin scroll horizontal** a 360 px en ninguna pantalla y foco visible en todos los controles (el anillo `:focus-visible` pasó de Bootstrap a `globals.css`).

## Verificación en producción (EH-57, 9 de diciembre de 2026)

Con el rediseño completo y EH-58 mergeada, se midió la demo publicada (https://entre-hilos-mocha.vercel.app/) con Lighthouse 13 móvil (3 corridas por página, red real hacia Vercel; el CSS publicado pesa 49 KB en total, sin Bootstrap). Las capturas de la demo están en [`capturas-eh-57/`](capturas-eh-57/), con la comparativa del diseño anterior contra el actual (`comparativa-<pantalla>-<ancho>.png`).

| Página            | Rendimiento | Accesibilidad | Buenas prácticas | SEO             | LCP       | CLS | TBT       |
| ----------------- | ----------- | ------------- | ---------------- | --------------- | --------- | --- | --------- |
| `/`               | **100**     | 100           | 100              | 100             | 1,6–1,7 s | 0   | 44–57 ms  |
| `/category/hilos` | 99–100      | 100           | 100              | 100             | 1,6–1,7 s | 0   | 23–96 ms  |
| `/item/<id>`      | 99–100      | 100           | 100              | 92 (ver arriba) | 1,6–2,0 s | 0   | 16–34 ms  |
| `/cart`           | 100         | 100           | 100              | 66 (`noindex`)  | 1,2–1,6 s | 0   | 18–35 ms  |
| `/checkout`       | 96–98       | 100           | 100              | 66 (`noindex`)  | 2,3–2,4 s | 0   | 47–161 ms |
| `/nosotros`       | 95–98       | 100           | 100              | 100             | 2,3–2,9 s | 0   | 23–37 ms  |

En `/`, lo esperado era Rendimiento 95–97, Accesibilidad 100, Buenas prácticas 100 y CLS 0: se cumple y mejora. La diferencia con las mediciones locales se debe a que Vercel sirve desde una CDN con compresión y caché.

**Vista previa al compartir (Open Graph).** Revisada en el HTML publicado: `og:title`, `og:description`, `og:site_name`, `og:locale` (`es_AR`), `og:image` (PNG de 1200×630, responde 200) y `twitter:card` (`summary_large_image`) en la home, las categorías, el detalle y Nosotros. El detalle usa la imagen de la marca porque la ilustración del producto es SVG. `/sitemap.xml` (21 URLs) y `/robots.txt` (excluye `/cart` y `/checkout`) responden 200. No se probó cómo se ve la tarjeta dentro de WhatsApp o LinkedIn (hace falta compartir el enlace desde esas apps).

**Flujo de compra.** Se recorrió en la demo con el navegador automatizado: catálogo → detalle → carrito (con un producto cargado en `localStorage`) → formulario del checkout. **No se envió ninguna orden**, para no escribir en la base de producción.

**Hallazgo: el 404 de rutas inválidas responde con status 200 en producción.** `/category/no-existe` y `/checkout/success?order=x` muestran la página "No encontramos esta página" (la reescritura de `src/proxy.ts` funciona: `X-Matched-Path: /_not-found`), pero Vercel responde **200** en lugar de 404; una ruta que no existe (`/ruta-cualquiera`) sí devuelve 404, y en local las tres devuelven 404. Para los buscadores es un _soft 404_ (la página no entra al sitemap, pero podría indexarse). **Corregido en [EH-59](https://matiasvaldez33.atlassian.net/browse/EH-59):** el proxy ya no reescribe a `/_not-found` (en Vercel se servía como una página prerenderizada normal) sino a una ruta que ninguna página sirve, y Vercel la trata como una URL inexistente. Verificado en un Preview Deployment: `/category/no-existe` y `/checkout/success?order=x` responden 404 con la página del sitio; `/category/lanas`, `/checkout/success` y `/ruta-cualquiera` siguen igual (200, 200 y 404).

**No se pudo cubrir desde el entorno de desarrollo:** la prueba en un iPhone con Safari (la hace el dueño, ver EH-57) y los datos reales del local (`STORE_INFO` sigue siendo ficticio).

## Pendientes

- Los datos del local (`STORE_INFO`) siguen siendo ficticios: el mapa y los horarios se reemplazan todos juntos al retomar el negocio.

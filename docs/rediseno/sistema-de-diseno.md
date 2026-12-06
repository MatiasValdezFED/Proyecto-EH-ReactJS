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

Las duraciones y curvas son las de los [principios de animación](referencias.md#principios-de-animación); la infraestructura para animar (motion y `prefers-reduced-motion` global) es la tarea [EH-47](https://matiasvaldez33.atlassian.net/browse/EH-47).

## Tipografía cargada

`src/app/layout.tsx` carga las dos familias aprobadas con `next/font/google`: se **autoalojan** (no se pide nada a Google en tiempo de ejecución), con `display: swap` y un fallback con métricas ajustadas que evita saltos de layout. Cada una expone una variable CSS (`--font-fraunces`, `--font-inter`) que consumen los tokens `--font-heading` y `--font-body`.

- **Inter** (variable) para todo el texto, botones y formularios.
- **Fraunces**, solo peso 600, para los títulos **h1 a h3**. Los h4 a h6 (por ejemplo el nombre en la tarjeta de producto) quedan en Inter; así las pantallas sin títulos grandes, como la home, no descargan Fraunces. EH-51 puede cambiarlo si decide usar Fraunces en la tarjeta.
- Ninguna de las dos se precarga (`preload: false`): precargarlas empeoraba el LCP medido (ver "Medición").

## Componentes base

Están en `src/components/ui/`, cada uno con su CSS Module y su test. No tienen lógica de negocio: solo presentación y accesibilidad. Los estilos solo usan tokens y respetan `prefers-reduced-motion`.

| Componente  | Props principales                                                                                            | Notas                                                                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`    | `variant` (`primary` · `secondary` · `ghost`), `size` (`sm` · `md` · `lg`), `loading`, `fullWidth`, `href`   | Con `href` se renderiza como enlace de Next con el mismo aspecto. `loading` bloquea la acción y avisa `aria-busy`. `md` y `lg` tienen 44 px de alto mínimo.                                                     |
| `Badge`     | `variant` (`neutral` · `brand` · `accent` · `success` · `error` · `warning`)                                 | Para "Últimas unidades", "Sin stock", "Nuevo". El acento lleva texto oscuro.                                                                                                                                    |
| `Card`      | `as` (`div` · `article` · `section` · `aside` · `li`), `padding`, `tone` (`surface` · `tint`), `interactive` | `interactive` sube 2 px y acentúa la sombra al pasar el mouse; solo se anima `transform` y `opacity`.                                                                                                           |
| `Container` | `as`, `size` (`default` 1320 px · `narrow` 720 px)                                                           | Centra y aplica `--page-gutter` a los costados.                                                                                                                                                                 |
| `Skeleton`  | `shape` (`text` · `rect` · `circle`), `width`, `height`                                                      | Decorativo (`aria-hidden`): la pantalla debe avisar la carga con `aria-busy`. Pulsa con opacidad; es el único movimiento en bucle permitido junto al indicador de `Button`, porque comunica un estado de carga. |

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

## Qué se hace con Bootstrap

**Decisión: se mantiene, pero solo de forma transitoria y sin que mande sobre el diseño. Sale en EH-48.**

| Parte de Bootstrap                                                                     | Hoy                                                | Destino                                                                                                                  |
| -------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Navbar, Nav y colapsable (`react-bootstrap`)                                           | Lo usa `NavBar`                                    | **Se reemplaza en EH-48** por el panel lateral animado; ahí se quitan `react-bootstrap` y `bootstrap` de `package.json`. |
| Reboot (`box-sizing`, márgenes y resets)                                               | Se conserva: las pantallas actuales dependen de él | Se reemplaza por un reset propio mínimo en EH-48, junto con el retiro del CSS.                                           |
| Clases `btn`, `btn-primary`, `card*`, `container`, `spinner-border`, `visually-hidden` | Siguen en varias pantallas actuales                | Cada una pasa a `Button`, `Card`, `Container` y `Skeleton` cuando se rediseña su pantalla (EH-50 a EH-52).               |
| Grilla, utilidades y JavaScript de Bootstrap                                           | No se usan                                         | —                                                                                                                        |

Qué se hizo ya en esta tarea para que Bootstrap no contradiga a los tokens:

- Sus variables (`--bs-body-font-family`, `--bs-body-color`, `--bs-link-color`…) apuntan a los tokens, definidas en `tokens.css` (que se importa después del CSS de Bootstrap).
- `.btn-primary` toma marca, hover y presionado de los tokens.
- Los estilos globales de botones, enlaces, campos de formulario y encabezados salen de los tokens.
- El tema es **solo claro** (`color-scheme: light`): se quitó la variante oscura, que dejaba los fondos beige sobre un fondo `#242424` y no formaba parte de la paleta aprobada.

Alternativa descartada: importar solo parciales de Bootstrap con Sass. Suma una herramienta de compilación para algo que se retira en pocas tareas.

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

## Pendientes que quedan en otras tareas

- Las alertas de Toastify (`AddToCart.tsx`) tienen el degradé de marca como hex en JavaScript: se pasan a tokens al rediseñarlas.
- `prefers-reduced-motion` global y las utilidades de animación: EH-47.
- Quitar Bootstrap y el estilo heredado de botones: EH-48 y tareas de pantallas.

# Rediseño: tiendas de referencia y dirección visual

Documento de la tarea [EH-45](https://matiasvaldez33.atlassian.net/browse/EH-45), parte de la épica [EH-44](https://matiasvaldez33.atlassian.net/browse/EH-44). Fija **qué se quiere imitar** antes de tocar código. La dirección (paleta, tipografía, animación) está propuesta y **pendiente de aprobación del dueño** (ver "Decisiones pendientes").

## Cómo se hizo

El 5 de diciembre de 2026 se visitaron 5 tiendas con Chrome (escritorio de 1280 px y celular de 390 px): home, listado, detalle de producto y, donde se pudo, el agregado al carrito. De cada home se midieron con el navegador la tipografía, los colores y las transiciones CSS (`transition-duration` y `transition-timing-function` calculados de todos los elementos). Los números son de una sola visita y de la home: sirven para ver tendencias, no como especificación.

Limitaciones:

- En Zara Home el aviso de región y en Hobbii el aviso de privacidad (Usercentrics) no se pudieron cerrar de forma automática; las capturas los muestran.
- De Søstrene Grene solo se capturó la home (el listado y el detalle no se encontraron con el script).
- En ninguna de las tiendas se vio un mini-carrito lateral tras agregar un producto: Hobbii abre un selector de color, W&G no agregó sin elegir color y LoveCrafts solo actualiza el contador del carrito. El mini-carrito (EH-49) es una decisión de producto, no algo observado.
- Las capturas de terceros son de uso interno: quedan en `docs/rediseno/capturas/` **sin versionar** (la carpeta está en `.gitignore`) y no van al README ni a la demo.

## Las 5 referencias

| Tienda                                                 | Rubro               | Qué se mira                                                                                             | Tipografía y color medidos                                                                                             | Transiciones medidas                                                              |
| ------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [Hobbii](https://hobbii.com/)                          | Lanas, económica    | Buscador grande, listado con filtros en acordeón, selector de color en ventana                          | Open Sans 400, botón turquesa `rgb(0,171,190)`, esquinas rectas                                                        | 0,15 s (26 elementos), 0,3 s (13), curva `cubic-bezier(.4,0,.2,1)`                |
| [Wool and the Gang](https://www.woolandthegang.com/en) | Lanas, moda         | Héroe partido en dos mitades, tarjetas con foto editorial, detalle limpio con migas de pan              | Trade Gothic 600 en mayúsculas, fondo blanco, textos negros, acento ciruela                                            | Casi sin transiciones (0,4 s `ease`, 2 elementos); 2 videos                       |
| [LoveCrafts](https://www.lovecrafts.com/en-gb)         | Lanas, mercado      | Buscador protagonista, chips de navegación en celular, tarjetas con insignia SALE, contador del carrito | Open Sans 600, azul `rgb(0,115,204)` para enlaces, tarjetas con esquinas redondeadas                                   | 0,3 s (44 elementos), 0,2 s (12); curvas `cubic-bezier(0,0,.2,1)` y `(.4,0,.2,1)` |
| [Søstrene Grene](https://sostrenegrene.com/en-gb)      | Deco y manualidades | Héroe de foto a ancho completo con un solo botón, "Categorías populares", tono cálido                   | Brandon Grotesque (títulos) + Canada Type Gibson (texto); fondo crema `rgb(255,254,248)`, texto marrón `rgb(80,65,57)` | 0,3 s (21 elementos), `ease` y `ease-in-out`                                      |
| [Zara Home](https://www.zarahome.com/es/)              | Hogar, premium      | Menú hamburguesa en escritorio, hero inmersivo a pantalla completa, mucho aire                          | ZH-Sans 500, blanco y negro                                                                                            | 0,4 s en 66 elementos con `cubic-bezier(.25,.8,.25,1)`                            |

## Lo que se repite (y respalda los principios de animación)

- **Duraciones cortas.** Todas se mueven entre 0,15 s y 0,4 s; la más usada es 0,3 s. Solo unos pocos elementos llegan a 0,5 s o 0,7 s.
- **Curvas de desaceleración.** Predominan `cubic-bezier(.4,0,.2,1)` y `cubic-bezier(0,0,.2,1)`; Zara Home usa una más expresiva, `cubic-bezier(.25,.8,.25,1)`, para casi todo.
- **Pocas animaciones largas.** Hay `@keyframes` en muy pocos elementos (0 a 5 por home). El "efecto moderno" sale de transiciones cortas y bien elegidas, no de animaciones constantes.
- **Header fijo** en 4 de las 5 (LoveCrafts no lo deja fijo en escritorio).

## Patrones a adoptar

| Patrón                                                                                 | Dónde se vio                                      | Qué se hace en nuestra tienda                                                   | Ticket |
| -------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| Buscador siempre a mano y carrito con contador                                         | Hobbii, LoveCrafts, Wool and the Gang             | Ícono de búsqueda que se expande y contador del carrito con una animación breve | EH-48  |
| Menú móvil limpio: hamburguesa, logo, búsqueda y bolsa                                 | Wool and the Gang, LoveCrafts                     | Panel lateral animado en vez del colapsable de Bootstrap                        | EH-48  |
| Héroe con un solo mensaje y un solo botón                                              | Wool and the Gang, Søstrene Grene                 | Titular, subtítulo y botón "Ver catálogo" sobre imagen o video optimizado       | EH-50  |
| Acceso por categorías con tarjetas visuales                                            | Søstrene Grene ("Popular categories"), LoveCrafts | Grilla con las 7 categorías de `CATEGORIES`                                     | EH-50  |
| Tarjeta centrada en la imagen, con insignias (NEW IN, SALE) en la esquina              | Wool and the Gang, LoveCrafts                     | Imagen grande, título, precio e insignias "Últimas unidades" y "Sin stock"      | EH-51  |
| Chips de categoría que se deslizan en celular, contador de resultados y orden          | LoveCrafts, Hobbii                                | Reemplazan al formulario actual; el estado sigue viviendo en la URL             | EH-51  |
| Detalle en dos columnas con migas de pan, precio grande y botón de compra bien visible | Wool and the Gang, LoveCrafts                     | Bloque de compra fijo en escritorio y barra inferior en celular                 | EH-52  |
| Mucho aire y fotos grandes                                                             | Zara Home, Søstrene Grene                         | Más espacio entre secciones y tipografía con jerarquía clara                    | EH-46  |
| Tono cálido (crema y marrón)                                                           | Søstrene Grene                                    | Fondo crema y texto en marrón oscuro en lugar de blanco y negro puros           | EH-46  |

## Patrones a evitar

- **Ventanas emergentes al entrar** (aviso de región, boletín del 15 %, privacidad que tapa la home): en 4 de las 5 tiendas la primera pantalla está tapada. Nuestro sitio no tiene ninguna y se mantiene así.
- **Carruseles automáticos** (Hobbii y LoveCrafts rotan banners y necesitan un botón de pausa): un solo mensaje fijo es más claro y más accesible.
- **Franjas de ofertas y urgencia** ("hasta 70 % OFF"): no hay promociones reales y no se inventan.
- **Menús de 8 a 10 entradas**: nosotros tenemos 7 categorías más "Nosotros"; se mantiene así.
- **Íconos de confianza** ("envío gratis", "pagos seguros", "devoluciones a los 21 días"): solo si se corresponden con algo real del local. Lo real hoy es pedir por WhatsApp y armar el pedido online.
- **Funciones de otro tamaño de negocio** (reseñas, lista de deseos, biblioteca de patrones, comunidad): fuera del alcance.

## Propuesta de dirección para Entre Hilos

Se conserva el logo y el **bordó `#72002E`** como color de marca. Se pasa de una paleta casi plana (bordó, blanco y un beige amarillento) a una con superficies más cálidas y un acento. Las proporciones propuestas son de uso, no de decoración: mucho crema y texto oscuro, bordó solo en acciones y marca, mostaza en detalles.

### Paleta

| Rol               | Color                                    | Uso                                                          |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------ |
| Marca             | `#72002E`                                | Botones primarios, enlaces, precio, logo                     |
| Marca oscura      | `#5A0024`                                | Hover y presionado                                           |
| Superficie rosada | `#FBF1F4`                                | Fondo de tarjetas y de ilustraciones                         |
| Fondo             | `#FAF6F0`                                | Fondo de página (crema cálido, menos amarillo que el actual) |
| Texto             | `#2A1A20`                                | Texto principal                                              |
| Texto secundario  | `#6B5560`                                | Descripciones y textos de apoyo                              |
| Acento            | `#C98B2B` (mostaza, de la lana del hero) | Insignias y detalles, **siempre con texto oscuro**           |
| Éxito / Error     | `#2F6B4F` / `#B00020`                    | Estados de formulario y confirmaciones                       |

Contrastes calculados (WCAG, mínimo AA: 4,5 para texto normal):

| Combinación                                               | Relación |
| --------------------------------------------------------- | -------- |
| Texto `#2A1A20` sobre fondo `#FAF6F0`                     | 15,4     |
| Texto secundario `#6B5560` sobre fondo `#FAF6F0`          | 6,3      |
| Blanco sobre bordó `#72002E` (botón)                      | 12,0     |
| Bordó `#72002E` sobre fondo `#FAF6F0`                     | 11,1     |
| Texto oscuro `#2A1A20` sobre mostaza `#C98B2B` (insignia) | 5,7      |
| Error `#B00020` sobre blanco                              | 7,3      |

Combinaciones descartadas: blanco sobre mostaza (2,9) y gris rosado `#8A6F7A` sobre crema (4,2); no cumplen AA.

### Tipografía (dos opciones, ambas con `next/font` y sin cargar nada externo en tiempo de ejecución)

| Opción                                  | Títulos                | Texto | Sensación                                              |
| --------------------------------------- | ---------------------- | ----- | ------------------------------------------------------ |
| **A. Cálida y editorial** (recomendada) | Fraunces (serif suave) | Inter | Artesanal, cercana, ideal para una mercería familiar   |
| **B. Limpia y moderna**                 | Plus Jakarta Sans      | Inter | Más neutra, parecida a una tienda de tecnología o moda |

La recomendada es la A: el logo ya tiene trazo manuscrito y la propuesta se apoya en lo artesanal. Inter ya está nombrada en el CSS actual, pero hoy no se carga (se ve la tipografía del sistema).

### Principios de animación

Salen de las duraciones y curvas medidas arriba.

| Tipo              | Duración     | Curva                        | Ejemplos                                            |
| ----------------- | ------------ | ---------------------------- | --------------------------------------------------- |
| Microinteracción  | 150 ms       | `cubic-bezier(.4,0,.2,1)`    | Hover de botones y enlaces, presionado              |
| Estándar          | 300 ms       | `cubic-bezier(0,0,.2,1)`     | Zoom de tarjeta, panel lateral, cambio del contador |
| Entrada destacada | 400 a 500 ms | `cubic-bezier(.25,.8,.25,1)` | Héroe, aparición de secciones al hacer scroll       |

Reglas:

1. Se anima solo `transform` y `opacity` (no ancho, alto ni posición), para que no haya saltos de layout (CLS).
2. Las secciones aparecen **una sola vez** al entrar en pantalla; el escalonado entre tarjetas es de 60 ms como máximo y hasta 8 elementos.
3. Nada dura más de 500 ms ni se repite en bucle.
4. Con `prefers-reduced-motion: reduce` se anula todo lo no esencial.
5. No se usan carruseles automáticos, parallax ni scroll controlado por la página.

### Boceto de la home

```
┌────────────────────────────────────────────────────┐
│ [Logo]  Hilos Tejidos Cierres …   [🔍]      [🛍 2] │  header fijo, se compacta al scroll
├────────────────────────────────────────────────────┤
│                                                    │
│   Todo para tus labores                            │  héroe: un mensaje, un botón
│   Hilos, lanas y más, a un pedido de distancia     │  (entra con fundido y subida de 16 px)
│   [ Ver catálogo ]                                 │
│                                                    │
├────────────────────────────────────────────────────┤
│  Comprá por categoría                              │
│  [Hilos] [Tejidos] [Cierres] [Elásticos]           │  tarjetas con la ilustración de cada una
│  [Lanas] [Lencería] [Tinturas]                     │
├────────────────────────────────────────────────────┤
│  Novedades                                         │  4 productos más recientes con stock
│  [card] [card] [card] [card]                       │
├────────────────────────────────────────────────────┤
│  Cómo comprar:  1 Elegí  →  2 Armá el pedido  →    │  el flujo real, sin promesas inventadas
│                 3 Enviá por WhatsApp               │
├────────────────────────────────────────────────────┤
│  Todos los productos   [Buscar] [Ordenar]          │
│  [chips de categoría]            12 productos      │
│  [card] [card] [card] [card] …                     │
├────────────────────────────────────────────────────┤
│ Footer: marca · categorías · contacto · WhatsApp   │
└────────────────────────────────────────────────────┘
```

## Decisiones pendientes del dueño

1. **Tipografía:** A (Fraunces + Inter) o B (Plus Jakarta Sans + Inter).
2. **Fondo y acento:** aprobar el crema cálido `#FAF6F0` y la mostaza `#C98B2B`, o mantener el beige actual.
3. **Héroe:** hoy el sitio tiene un video de lanas (`public/videos/lanas2.mp4`) y no hay fotos reales de productos. Opciones: conservar el video optimizado (EH-55) o usar una imagen.
4. **Cuando EH-45 esté aprobado**, ajustar las descripciones de las tareas de la épica que cambien de alcance.

## Capturas (solo uso interno, no versionadas)

Están en `docs/rediseno/capturas/`, con la forma `<tienda>-<n>-<pantalla>-<escritorio|mobile>.png`:
`hobbii`, `woolandthegang`, `loveknitting` (home, listado, tarjeta con hover, detalle, agregar al carrito, y home, listado y detalle en celular), `sostrenegrene` y `zarahome` (solo home).

# Revisión de seguridad del panel (EH-77)

Revisión hecha el 28 de diciembre de 2026 sobre la rama `EH-77-revision-de-seguridad`, antes del cierre del panel (EH-78). Cubre las páginas y acciones de `/admin`, el ingreso de la administradora y de clientes con Google, las subidas de fotos, los encabezados y las dependencias.

## Resumen

| Área                                                | Estado                                                            | Dónde queda verificado                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Autorización de páginas, acciones y rutas del panel | Verificada y blindada con una matriz de tests                     | `src/app/admin/authorization-matrix.test.ts`                              |
| Cookies de sesión y cierre de sesión                | Verificadas                                                       | `src/lib/auth-options.test.ts`                                            |
| Origen y CSRF                                       | Verificados. **Hallazgo 1 corregido** (Route Handler de imágenes) | `src/lib/request-origin.test.ts`, `route.test.ts`, `auth-options.test.ts` |
| Límite de intentos y mensajes del login             | Verificados (ya cubiertos en EH-65)                               | `src/lib/auth-options.test.ts`                                            |
| Encabezados de seguridad                            | **Hallazgo 2 corregido** (no había CSP ni anti-clickjacking)      | `src/lib/security-headers.test.ts` + recorrido en el navegador            |
| Subidas de fotos                                    | Verificadas                                                       | `src/lib/images/validation.test.ts`, `storage.test.ts`                    |
| Google no escala a admin; `callbackURL`             | Verificados                                                       | `src/lib/auth-options.test.ts`, `src/lib/safe-redirect.test.ts`           |
| Datos personales en logs                            | **Hallazgo 3 corregido** (checkout)                               | `src/app/checkout/actions.test.ts`                                        |
| Secretos en el repositorio                          | Sin hallazgos                                                     | ver "Secretos"                                                            |
| `npm audit`                                         | **Hallazgo 4**: crítica y moderadas resueltas o justificadas      | ver "Dependencias"                                                        |
| `/security-review` sobre la rama                    | Sin hallazgos de severidad alta ni media                          | ver "Revisión automatizada"                                               |

No quedan hallazgos de severidad alta sin resolver.

## Hallazgos corregidos

### 1. El Route Handler de imágenes no comprobaba el origen (media)

Next compara `Origin` con `Host` en las Server Actions, pero **no** en los Route Handlers. `POST /api/admin/images` (que emite el permiso para subir una foto a Vercel Blob) solo exigía la sesión. La cookie es `SameSite=Lax`, así que un POST entre sitios no la lleva, pero esa era la única barrera.

**Corrección.** `isSameOriginRequest` (`src/lib/request-origin.ts`) rechaza con 403 un pedido cuyo `Origin` no coincide con el host, o que sin `Origin` trae `Sec-Fetch-Site: cross-site` o `same-site`. Se evalúa **después** de `requireAdmin()`: un cliente sigue recibiendo 404 y no se revela nada.

### 2. No había encabezados de seguridad (media)

Solo existían `X-Robots-Tag` y `Cache-Control` para `/admin`. Cualquier sitio podía enmarcar la tienda y el panel (clickjacking) y no había política de contenido.

**Corrección.** `src/lib/security-headers.ts`, aplicado a todas las rutas desde `next.config.ts`:

- `Content-Security-Policy` con `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` y orígenes explícitos para lo que la tienda usa (fotos de Vercel Blob, avatar de Google, subida a `vercel.com/api/blob`, mapa de Google). En Preview Deployments suma los orígenes de la barra de Vercel; en desarrollo permite `eval` y WebSocket.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sin cámara, micrófono, ubicación ni pagos, y `Strict-Transport-Security` (no en desarrollo).
- Las respuestas de `/admin` conservan `no-store` y `noindex`.

**Verificación.** Con `next build` + `next start` se recorrieron portada, detalle de producto, mini-carrito, checkout, "Nosotros" (mapa), `/ingresar` y `/admin/login` sin una sola violación de la CSP. Como control, un recurso ajeno inyectado a propósito sí se bloqueó y quedó en la consola.

### 3. El log de errores del checkout podía incluir datos del cliente (media)

El error de una consulta de Drizzle trae en su `message` la consulta y el valor de sus parámetros. Si fallaba el `INSERT` de una orden, el nombre, el teléfono y el email del cliente quedaban en los logs de Vercel.

**Corrección.** `summarizeError` (`src/lib/safe-log.ts`) registra solo el tipo de error y el código, la restricción y la tabla de Postgres. No guarda `message`, `detail` ni parámetros. Lo usa `createOrder`. Un test de regresión falla si el log vuelve a incluir esos datos.

### 4. Dependencias vulnerables (ver "Dependencias")

## Verificado sin cambios

- **Matriz de autorización.** Cada página, layout, `generateMetadata`, Server Action y Route Handler de `/admin` y `/api/admin` se ejecuta con cuatro actores (anónimo, cliente, sesión sin rol y administradora) usando el `requireAdmin()` real: anónimo redirige a `/admin/login`, cliente recibe 404, y en ambos casos **no se toca** la base, el almacenamiento, la caché ni los datos del panel. Un bloque recorre el disco y falla si se agrega una página, acción o ruta sin sumarla a la matriz. Se comprobó con mutaciones que el test falla al quitar `requireAdmin()` de una acción o de una página y al crear una página nueva sin cubrir.
- **Cookies.** En producción la cookie de sesión es `__Secure-…`, `HttpOnly`, `Secure`, `SameSite=Lax`, sin `Domain` y dura 7 días. Cerrar sesión borra la fila de la base: la cookie vieja deja de servir. Una cookie inventada no sirve. El rol se lee de la base en cada pedido (no hay caché de cookie), así que quitar el rol de admin tiene efecto inmediato.
- **CSRF y origen en Better Auth.** Cerrar sesión y cambiar la contraseña desde otro `Origin` responden 403 y no cambian nada. Se dejaron `disableOriginCheck` y `disableCSRFCheck` en `false` de forma explícita: por defecto Better Auth los apaga cuando `NODE_ENV=test`, y sin esto los tests nunca habrían visto un rechazo.
- **Login.** Mensaje idéntico para email inexistente y contraseña errónea, bloqueo por email aunque cambie la IP y límite por IP guardado en la base (EH-65).
- **Subidas.** Solo JPEG, PNG y WebP reconocidos por la **firma real** de los primeros bytes (no por el tipo declarado), hasta 5 MB, nombre generado `products/<uuid>.<ext>` y sin SVG. El permiso de subida lo emite solo la administradora y el servidor vuelve a comprobar el archivo antes de guardar su URL. Las fotos viven en otro origen (Vercel Blob).
- **Google.** La vinculación automática por email está desactivada: quien llegue con el email de la dueña no hereda su cuenta ni su rol. Todo usuario nuevo es `customer`. Un `callbackURL`, `errorCallbackURL` o `newUserCallbackURL` externo (también `//host`) se rechaza con 403, y el destino de retorno propio pasa por `safeReturnPath`.
- **Proxy.** Solo comprueba que exista la cookie (redirección optimista). `/api/admin/*` no pasa por el proxy y depende únicamente de `requireAdmin()`, que la matriz cubre.

## Secretos

- `.env*` está en `.gitignore` (solo se versiona `.env.example`) y ningún archivo `.env` apareció nunca en el historial.
- Una búsqueda de connection strings, claves de Google, tokens de Blob y claves privadas solo encontró valores de ejemplo (`.env.example`, el CI con `ci:ci@localhost` y los tests).
- Los únicos `console.*` fuera de tests son `console.error` de errores del servidor. Tras el hallazgo 3 ninguno registra datos personales; los del panel registran el error completo pero solo manejan datos de catálogo.

## Dependencias (`npm audit`)

Antes: 10 vulnerabilidades (1 baja, 4 moderadas, 4 altas, 1 crítica). Después de `npm audit fix` (sin cambios de versión mayor): 4 moderadas y 4 altas. Con `@vercel/blob@3.0.1` (EH-81, 29 de diciembre de 2026): **4 moderadas, ninguna alta ni crítica**.

| Paquete                                                                                                   | Severidad                   | Decisión                                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cross-spawn`, `minimatch`                                                                                | Crítica y baja              | **Corregidas** con `npm audit fix` (parches transitivos). `cross-spawn` afectaba solo a Windows.                                                                                                                       |
| `@vercel/blob` → `@vercel/oidc` → `@vercel/cli-config` → `zod` (< 4.6.6, memoria con colecciones enormes) | Alta (4 avisos encadenados) | **Corregida** en EH-81 con `@vercel/blob@3.0.1` (requiere Node ≥ 22, declarado en `engines`; CI usa 22 y el proyecto en Vercel, 26.x).                                                                                 |
| `drizzle-kit` → `@esbuild-kit/*` → `esbuild` (servidor de desarrollo)                                     | Moderada (4 avisos)         | **Justificada.** Es una herramienta de desarrollo (migraciones) que no se despliega; el aviso afecta al servidor de desarrollo de esbuild, que no se usa. El "arreglo" que ofrece npm es bajar `drizzle-kit` a 0.18.1. |

## Revisión automatizada

`/security-review` sobre los cambios de la rama: **sin vulnerabilidades de confianza alta**. Candidatos evaluados y descartados:

- `script-src 'unsafe-inline'` (decisión, ver abajo).
- Que `isSameOriginRequest` acepte pedidos sin `Origin` ni `Sec-Fetch-Site`: solo pueden venir de clientes que no son navegadores y no llevan la cookie de nadie; la autenticación corre antes.
- `X-Forwarded-Host` falsificable: no lo puede fijar un sitio malicioso desde el navegador y Vercel lo reescribe.

## Decisiones: lo que no se corrige

1. **CSP sin nonce (`'unsafe-inline'` en scripts y estilos).** Un nonce exige renderizar cada página en cada pedido (`connection()`), y la tienda perdería la generación estática y la caché del CDN. La política igual impide `<object>`, `<base>`, formularios hacia afuera y el enmarcado, y limita imágenes, red y marcos a los orígenes que se usan. Se revisa si algún día la tienda pasa a ser dinámica de todos modos.
2. **Límite de intentos con "ventana fija".** Es el de Better Auth, guardado en la tabla `rate_limit`; alcanza para una cuenta de administradora única.
3. **Un cliente logueado ve la 404 del sitio con status 200 en `/admin`.** Límite conocido de EH-67 (`loading.tsx` ya empezó a transmitir); no revela el panel.
4. **Los `console.error` del panel registran el error completo.** Solo manejan datos de catálogo, no datos personales.

## Verificación en el entorno real de Vercel

Estos puntos de los criterios de aceptación no se pueden comprobar desde una máquina local. Se hacen sobre un Preview Deployment o sobre producción, según el caso:

- [x] **Encabezados** (producción, tras mergear el PR #62): `/`, `/admin/login` y `/api/auth/get-session` devuelven la CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y HSTS; `/admin/login` conserva `X-Robots-Tag: noindex, nofollow`. Para `/api/auth/get-session` usar `curl -i` (un `GET`): con `curl -I` (`HEAD`) Better Auth responde 404.
- [ ] **Cookie de sesión** con `__Secure-`, `HttpOnly`, `Secure` y `SameSite=Lax` tras ingresar como administradora (herramientas del navegador). Preview o producción.
- [ ] **Panel bajo la CSP**: subir una foto de producto (conexión a `vercel.com/api/blob`) con la consola abierta, sin violaciones. En un Preview, revisar además la barra de Vercel.
- [ ] **Ingreso con Google de punta a punta** (redirección y retorno bajo `form-action 'self'`). **Solo en producción** (o en local): Google no admite comodines en los redirect URIs, así que los Preview Deployments no pueden iniciar sesión con Google (EH-62). Se hace con la verificación de EH-78.
- [x] Actualizar `@vercel/blob` a la versión 3 (EH-81).
- [ ] **Subida real con la versión 3** (EH-81): subir, reemplazar y borrar una foto sin violaciones de CSP. Ver "Prueba de la subida con `@vercel/blob@3`".

## Prueba de la subida con `@vercel/blob@3` (EH-81)

**Comprobado sin salir de la máquina** (en Node y con la red simulada, no en un navegador): el recorrido permiso → `upload` → `head` → `del` de la 3.0.1 funciona, y el navegador y el servidor siguen hablando con `https://vercel.com/api/blob`. La CSP no cambia.

**Pendiente, a cargo de la persona dueña del proyecto:** la subida contra un almacenamiento real. Un Preview Deployment **no sirve** tal como está configurado el proyecto: comparte con producción el store `entre-hilos-imagenes` y las variables de la base, y no tiene `BETTER_AUTH_SECRET` para ingresar como administradora. Se hace en local, con un store de prueba y la rama `dev` de Neon:

1. En Vercel > Storage, crear un store Blob **público** de prueba, sin conectarlo al proyecto, y copiar su token.
2. En una copia del repositorio **sin** `.env.local` (así nada apunta a producción), correr en PowerShell:

```powershell
$env:DATABASE_URL = "<connection string de la rama dev de Neon>"
$env:BLOB_READ_WRITE_TOKEN = "<token del store de prueba>"
$env:BETTER_AUTH_SECRET = "<cualquier texto aleatorio de 32 caracteres o más>"
$env:BETTER_AUTH_URL = "http://localhost:3000"
npm.cmd ci
npm.cmd run build
npm.cmd start
```

3. Si `dev` no tiene administradora, crearla antes con `npm.cmd run db:create-admin` (ver el README).
4. En http://localhost:3000/admin, con la consola del navegador abierta: crear un producto con foto, verlo en el panel y en la tienda, reemplazar la foto y eliminar el producto. En el store de prueba no tiene que quedar ninguna foto, y en la consola no tiene que aparecer ninguna violación de CSP.
5. Cerrar esa terminal y borrar el store de prueba.

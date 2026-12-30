# Contrato de la API — Scaps

### E-commerce de gorras con visor de productos en 3D

Este documento lista los endpoints de la API con **método, ruta, request y response**. Es el acuerdo que permite que front y back avancen en paralelo: el frontend puede mockear estas respuestas y el backend implementarlas, sin pisarse. Las formas de los datos derivan del modelo de datos; ante cualquier duda de semántica de un campo, la fuente es `Modelo_de_Datos_Scaps`.

---

## 1. Convenciones generales

**Base URL y prefijo.** Todas las rutas cuelgan de un prefijo global `/api` (config en NestJS). En este documento las rutas se escriben relativas a ese prefijo (`/products` = `https://api.scaps.../api/products`). **Sin versionado de rutas** (`/api/v1`): el único consumidor de la API es el propio frontend, así que no hay clientes externos que se rompan ante un cambio de forma (front y back se despliegan juntos). Si en el futuro se abriera una API pública para terceros, el versionado se agrega en ese momento.

**Autenticación.** JWT en el header. Las rutas que piden sesión esperan:

```
Authorization: Bearer <token>
```

El token se obtiene en `POST /auth/login`, `POST /auth/register` o `POST /auth/google`, y **vence a las 2 horas**. El frontend lo guarda en `localStorage`, junto con el usuario en el estado de Zustand; al arrancar la app, si hay token guardado, la sesión se rehidrata con `GET /auth/me`, y si responde `401` (token vencido) se descarta todo y se manda al login.

**Por qué `localStorage` y no en memoria.** Guardarlo solo en memoria lo pierde en cada recarga de página, y eso rompe el checkout: Mercado Pago Checkout Pro redirige al usuario fuera del sitio y lo trae de vuelta con una carga completa, así que la página de retorno quedaría deslogueada y no podría consultar `GET /orders/:id` para mostrar el estado de la orden. El costo es la exposición a XSS; se acota con el vencimiento corto de 2 horas, y la superficie es chica porque la app no renderiza contenido cargado por usuarios.

No hay logout en el servidor: cerrar sesión es borrar el token del cliente. Antes de las 2 horas, un token deja de valer (`401`) si después de emitirlo la cuenta cambió la contraseña con `POST /auth/reset-password` o se unió a una de Google. La alternativa con cookie `httpOnly` y esquema *access + refresh* está registrada en [deuda técnica](../deuda-tecnica.md).

**Roles.** Cada endpoint indica quién puede llamarlo:

- **Público** — sin token.
- **Autenticado** — cualquier usuario logueado (token válido).
- **Admin** — usuario con `es_admin = true`. Devuelve `403` si un usuario común lo llama.

**Emails.** Se guardan y se comparan siempre en minúsculas: `Juan@mail.com` y `juan@mail.com` son la misma cuenta.

**Dinero.** Los montos (`precio`, `total`, `precio_unitario`, `subtotal`) viajan como **string decimal** (ej. `"15999.00"`), no como número, para no arrastrar los errores de redondeo del `float` de JSON. El backend usa `decimal` en la base (ver modelo de datos); el string preserva esa exactitud de punta a punta.

**Fechas.** Formato ISO 8601 en UTC (ej. `"2026-07-18T14:32:00.000Z"`).

**Paginación.** Los listados largos (catálogo, órdenes) aceptan `?page=1&limit=20` y responden con un sobre:

```json
{
  "data": [ /* ... */ ],
  "meta": { "page": 1, "limit": 20, "total": 47, "total_pages": 3 }
}
```

Los recursos que no paginan (el carrito, una ficha) devuelven el objeto directo, sin sobre.

**Formato de errores.** Se usa el estándar de NestJS:

```json
{
  "statusCode": 400,
  "message": ["El email no es válido", "La contraseña debe tener al menos 8 caracteres"],
  "error": "Bad Request"
}
```

`message` es un string o un arreglo de strings (cuando la validación de entrada falla en varios campos a la vez).

**Códigos de estado que se usan.** `200` OK · `201` creado · `204` sin contenido · `400` request inválido · `401` sin autenticar (token faltante o vencido) · `403` sin permiso (rol) · `404` no encontrado · `409` conflicto (ej. email ya registrado, stock insuficiente) · `429` demasiadas peticiones seguidas · `503` Google no responde (solo en `POST /auth/google`).

**Límite de peticiones.** Se cuenta por minuto, por IP y por endpoint: hasta 10 en cada `POST` de `/auth` y hasta 300 en el resto. Al pasarse, ese endpoint responde `429` durante un minuto; `Retry-After` dice cuántos segundos faltan.

**CORS.** El backend acepta el origen del frontend (Vercel) — es la única config extra por separar los despliegues, ya prevista en el plan. **Tiene que aceptar también los previews de Pull Request**, que Vercel publica en una URL distinta por cada PR: si solo se permite el dominio de producción, quien revise un PR va a comer un error de CORS en todas las llamadas. Se resuelve permitiendo el patrón de los previews, no una URL fija. No afecta las formas de este contrato.

**Nomenclatura de rutas y campos.**

- **Rutas en inglés** (`/products`, `/cart`, `/orders`).
- **Campos de los recursos en español**, igual que el modelo de datos (`nombre`, `precio`, `es_admin`, `creado_en`, `glb_url`).
- El parámetro de ordenamiento se llama **`sort`** (en inglés) a propósito, para no chocar con "orden" en el sentido de *pedido*.

---

## 2. Tabla resumen

| Endpoint (método + ruta) | Rol | Descripción |
|---|---|---|
| `POST /auth/register` | Público | Registrar un cliente |
| `POST /auth/login` | Público | Iniciar sesión |
| `POST /auth/google` | Público | Ingresar o registrarse con Google |
| `POST /auth/forgot-password` | Público | Mandar por correo el enlace para elegir otra contraseña |
| `POST /auth/reset-password` | Público | Guardar la contraseña nueva, con el código de ese enlace |
| `GET /auth/me` | Autenticado | Datos del usuario actual |
| `GET /products` | Público | Catálogo (búsqueda, filtros, orden, paginado) |
| `GET /products/featured` | Público | Producto destacado de la landing |
| `GET /products/:slug` | Público | Ficha de un producto por slug |
| `POST /uploads/model` | Admin | Subir un `.glb`, devuelve la URL |
| `POST /uploads/image` | Admin | Subir una imagen, devuelve la URL |
| `GET /admin/products` | Admin | Listado completo (incluye inactivos) |
| `GET /admin/products/:id` | Admin | Producto por id (para editar) |
| `POST /products` | Admin | Crear producto |
| `PATCH /products/:id` | Admin | Editar producto |
| `DELETE /products/:id` | Admin | Baja lógica (`activo = false`) |
| `PUT /products/featured` | Admin | Elegir / reemplazar el destacado |
| `POST /products/:id/images` | Admin | Agregar una imagen más a la galería |
| `PATCH /products/:id/images/:imageId` | Admin | Editar una imagen |
| `DELETE /products/:id/images/:imageId` | Admin | Borrar una imagen |
| `GET /addresses` | Autenticado | Mis direcciones |
| `POST /addresses` | Autenticado | Crear dirección |
| `PATCH /addresses/:id` | Autenticado | Editar dirección |
| `DELETE /addresses/:id` | Autenticado | Borrar dirección |
| `GET /cart` | Autenticado | Mi carrito con totales |
| `POST /cart/items` | Autenticado | Agregar / sumar producto |
| `PATCH /cart/items/:id` | Autenticado | Cambiar cantidad |
| `DELETE /cart/items/:id` | Autenticado | Quitar ítem |
| `POST /cart/quote` | Público | Precios y total del carrito de un visitante, sin guardar nada |
| `POST /cart/merge` | Autenticado | Pasar a la cuenta el carrito de un visitante |
| `POST /cart/purchase` | Autenticado | Compra simulada: descuenta el stock y vacía el carrito |
| `POST /orders` | Autenticado | Checkout: crear orden + preferencia MP |
| `GET /orders` | Autenticado | Mis órdenes |
| `GET /orders/:id` | Autenticado / Admin | Detalle de una orden |
| `POST /webhooks/mercadopago` | Mercado Pago | Confirmación de pago (server-to-server) |
| `GET /admin/orders` | Admin | Todas las órdenes |
| `GET /admin/metrics` | Admin | Métricas mínimas del dashboard |

---

## 3. Autenticación

### `POST /auth/register` · Público

Registra un cliente nuevo y devuelve el token para dejarlo logueado.

**Request**
```json
{
  "email": "juan@mail.com",
  "password": "una-clave-segura",
  "nombre": "Juan",
  "apellido": "Pérez"
}
```

**Response** `201`
```json
{
  "user": {
    "id": "a3f9c1e0-4b2d-...",
    "email": "juan@mail.com",
    "nombre": "Juan",
    "apellido": "Pérez",
    "telefono": null,
    "es_admin": false,
    "creado_en": "2026-07-18T14:32:00.000Z",
    "actualizado_en": "2026-07-18T14:32:00.000Z"
  },
  "token": "eyJhbGciOi..."
}
```

**Notas**
- El `telefono` no se pide en el registro, para no sumar fricción al alta; se pide en el checkout (ver modelo de datos). `es_admin` siempre arranca en `false`.
- Los administradores no se crean por la API: se cargan por *seed* (un script que inyecta las filas directamente en la base de datos).
- `409` si el email ya está registrado.
- El objeto `user` (sin `password`) es el mismo que devuelven `login` y `me`.

### `POST /auth/login` · Público

**Request**
```json
{ "email": "juan@mail.com", "password": "una-clave-segura" }
```

**Response** `200` — mismo `{ "user": {...}, "token": "..." }` que register. `401` si las credenciales no coinciden.

### `POST /auth/google` · Público

Ingresa con una cuenta de Google. Si la persona todavía no tiene cuenta en Scaps, la crea. El frontend la manda a la página de Google y, cuando vuelve, llama a este endpoint con el código que trajo.

**Request**
```json
{
  "code": "4/0AfJohXn...",
  "code_verifier": "dBjftJeZ4CVP-mB92K27uhbUJU1p1r...",
  "redirect_uri": "https://scaps-web.vercel.app/login"
}
```

| Campo | Qué es |
|---|---|
| `code` | El código de un solo uso con el que Google devuelve a la persona |
| `code_verifier` | La clave que el frontend genera antes de ir a Google (PKCE). Sin ella, un código robado no sirve |
| `redirect_uri` | La dirección de vuelta que usó el frontend. Tiene que estar autorizada en Google |

**Response** `200` — mismo `{ "user": {...}, "token": "..." }` que register, también si la cuenta es nueva.

**Notas**
- La cuenta se reconoce por el identificador que Google le da a la persona (`google_id`), que no cambia aunque cambie su email. No se devuelve en ninguna respuesta.
- Al volver a ingresar no se pisan el nombre ni el email que la cuenta ya tenía.
- Una cuenta creada con Google no tiene contraseña: `POST /auth/login` le responde `401`. Si la persona elige una con `POST /auth/reset-password`, después entra de las dos formas.
- **Si el email ya tiene una cuenta con contraseña**, la persona entra a esa misma cuenta, la contraseña se anula y las sesiones que tenía abiertas se cierran. El registro no comprueba de quién es el email: si la contraseña siguiera valiendo, quien se hubiera registrado con un email ajeno podría seguir entrando.
- Lo anterior vale solo si Google garantiza que el email es de la persona: los de `@gmail.com` y los de organizaciones que los administran con Google. Si no, `409`.
- `409` también si la cuenta es de un administrador, que ingresa solo con contraseña, o si el email es de una cuenta unida a otra cuenta de Google.
- `401` si el código venció, ya se usó o no es de Google, o si Google no verificó el email.
- `503` si Google no responde, o si rechaza las credenciales de Scaps.

### `POST /auth/forgot-password` · Público

Manda por correo un enlace para elegir otra contraseña, si hay una cuenta con ese email.

**Request**
```json
{ "email": "juan@mail.com" }
```

**Response** `204`, sin cuerpo. `400` si el email no es válido.

**Notas**
- **Responde lo mismo, y tarda lo mismo, exista o no la cuenta.** Si no, se podría averiguar qué emails están registrados. Por eso tampoco avisa si el correo no se pudo mandar.
- El enlace lleva a `/restablecer#token=…` en el frontend. Vale por 30 minutos y se usa una sola vez. Si se pide otro, el anterior deja de valer.
- Cada cuenta recibe un correo cada 5 minutos, como máximo.
- También le llega a quien entra con Google. A un administrador no: su contraseña se cambia con el *seed*.

### `POST /auth/reset-password` · Público

Guarda la contraseña nueva y cierra las sesiones abiertas de la cuenta.

**Request**
```json
{ "token": "Zk3vT9qLw2XbN7sRf0uYc8...", "password": "otra-clave-segura" }
```

`token` es el código del enlace: lo que viene después de `#token=`.

**Response** `204`, sin cuerpo. No inicia sesión: la persona ingresa después con la contraseña nueva.

**Notas**
- `400` si la contraseña tiene menos de 8 caracteres. El enlace no se gasta: se puede volver a probar.
- `401` si el enlace venció, ya se usó o es inventado.

### `GET /auth/me` · Autenticado

Devuelve el usuario del token. Sirve para rehidratar la sesión al recargar la página.

**Response** `200` — el objeto `user` (sin `password`).

---

## 4. Productos (público)

### `GET /products` · Público

Catálogo. Devuelve **solo productos activos** en formato *card* (liviano, sin `glb_url` ni galería).

**Query params** (todos opcionales)

| Param | Ejemplo | Efecto |
|---|---|---|
| `q` | `trucker` | Búsqueda por nombre |
| `precio_min` | `5000` | Precio mínimo |
| `precio_max` | `20000` | Precio máximo |
| `en_stock` | `true` | Solo con `stock > 0` |
| `sort` | `precio_asc` | `precio_asc` · `precio_desc` · `nombre_asc` · `nombre_desc` · `recientes` (default) |
| `page` / `limit` | `1` / `20` | Paginación |

**Response** `200`
```json
{
  "data": [
    {
      "id": "…",
      "nombre": "Gorra Trucker Negra",
      "slug": "gorra-trucker-negra",
      "precio": "15999.00",
      "destacado": false,
      "imagen_principal": { "url": "https://cdn…/foto.webp", "alt": "Gorra trucker negra de frente" },
      "stock": 12
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 8, "total_pages": 1 }
}
```

**Notas**
- Los filtros son acotados a propósito: no hay categorías ni variantes en el MVP, así que hoy se filtra por texto, rango de precio y disponibilidad. Se puede ampliar sin romper el contrato.
- `imagen_principal` **siempre viene presente**: todo producto tiene al menos una imagen con una marcada como principal (la portada), garantizado desde su creación (relación 1..* del modelo de datos).
- `page` arranca en `1`, con un máximo de `10000`; `limit` vale `20` por defecto, con un máximo de `50`. Una página más allá del final devuelve `data: []`, no `404`; sin resultados, `total_pages` es `0`.
- `precio_min` y `precio_max` van con el formato de los montos, sin signo, con hasta dos decimales y hasta `99999999.99` (`5000` o `5000.50`). Si el mínimo supera al máximo, `400`.
- `en_stock=false` equivale a omitirlo: el catálogo no tiene un filtro de "sin stock". `stock_max` existe solo en `GET /admin/products`; acá devuelve `400`.
- `q` no distingue mayúsculas de minúsculas.
- Un parámetro que no está en la tabla, o uno con un valor inválido (un precio vacío incluido), devuelve `400`.

### `GET /products/featured` · Público

El único producto destacado, para el visor 3D de la landing. Trae el objeto **completo** (incluye `glb_url` y galería).

**Response** `200` — objeto **Producto (detalle)**, igual al de `GET /products/:slug`.
`404` si no hay ninguno destacado.

**Notas**
- El estado "sin destacado" está tolerado pero **no es deseado**: se alcanza solo como *consecuencia* (día uno sin productos, o baja del que estaba destacado), nunca a propósito. El backend **no auto-promueve** otro producto para llenar el hueco: deja el flag vacío y el dashboard le avisa al admin "elegí un destacado". Elegir el destacado sigue siendo una decisión deliberada del admin, no algo que adivine el sistema.
- Por eso la landing **nunca** debe verse vacía ante un `404`: el frontend está obligado a tener un **fallback** (el producto activo más reciente, o un hero estático). La garantía de "landing no vacía" vive en el front, porque hay un caso —catálogo sin productos activos— que el backend no puede tapar.

### `GET /products/:slug` · Público

Ficha de producto. Se busca por **slug** (el identificador público legible; ver modelo de datos), no por `id`. Solo productos activos.

**Response** `200` — objeto **Producto (detalle)**:
```json
{
  "id": "…",
  "nombre": "Gorra Trucker Negra",
  "slug": "gorra-trucker-negra",
  "descripcion": "Gorra trucker de malla, ajuste snapback.",
  "precio": "15999.00",
  "stock": 12,
  "destacado": false,
  "glb_url": "https://cdn…/gorra-trucker.glb",
  "activo": true,
  "creado_en": "…",
  "actualizado_en": "…",
  "imagenes": [
    { "id": "…", "url": "https://cdn…/1.webp", "alt": "…", "orden": 0, "es_principal": true },
    { "id": "…", "url": "https://cdn…/2.webp", "alt": "…", "orden": 1, "es_principal": false }
  ]
}
```

**Notas**
- `imagenes` viene ordenada por `orden`. La `es_principal` es la portada que se ve en la card del catálogo.
- Devuelve el `id`: el frontend admin lo usa para las mutaciones (que van por `id`, no por slug).
- `404` si el slug no existe o el producto está inactivo.

---

## 5. Productos (administración)

Todas admin. Las mutaciones van por **`id`**. Editar el `nombre` **no** cambia el `slug` (la URL queda estable; ver modelo de datos).

Arranca con la **subida de archivos**, donde se generan las URLs (del `.glb` y de las imágenes) que consumen varios de los endpoints de producto de más abajo.

### Subida de archivos

Dos endpoints dedicados suben archivos a Cloudflare R2 y devuelven la URL. Se hace **por el backend** (*backend-proxy*): el navegador manda el archivo a la API, que —con sus credenciales de R2— lo guarda y responde la URL. Se eligió esta vía sobre la URL prefirmada por simplicidad (subidas solo del admin, bajo volumen) y porque deja al backend validar y comprimir en el mismo paso.

Son **dos endpoints separados** —y no uno con un parámetro de tipo— porque cada uno tiene reglas propias: distintos formatos aceptados y distinto tope de tamaño. El tope se aplica en el borde del request (antes de leer el cuerpo), así que conviene que cada uno corte en su propio límite en vez de forzar el tope grande del `.glb` a las imágenes.

#### `POST /uploads/model` · Admin

Sube un `.glb` y devuelve su URL, para usarla como `glb_url`.

**Request** — `multipart/form-data`: `file` (el `.glb`).
**Response** `201`
```json
{ "url": "https://cdn…/gorra-trucker.glb" }
```

**Notas**
- Acepta `.glb` (`model/gltf-binary`), comprimido con **Draco** (ya previsto en el plan) para no golpear los límites de tamaño de request de Render. La compresión ocurre *antes* de subir; es un buen criterio de "hecho" para la tarea.
- Escape para el caso raro de un modelo que aún así se pase de la raya: subirlo a mano al bucket de R2 y pegar la URL directo en `glb_url` al crear el producto (el campo es un string; al backend le da igual cómo llegó la URL). No es el flujo oficial, pero sirve como válvula sin tocar arquitectura.

#### `POST /uploads/image` · Admin

Sube una imagen y devuelve su URL, para usarla en `imagenes` (al crear el producto con `POST /products` o al sumar a la galería con `POST /products/:id/images`).

**Request** — `multipart/form-data`: `file` (la imagen).
**Response** `201`
```json
{ "url": "https://cdn…/1.webp" }
```

**Notas**
- Acepta `image/png`, `image/jpeg`, `image/webp`, con un tope de tamaño propio (mucho más chico que el del `.glb`).

### `GET /admin/products` · Admin

Listado para el dashboard: **incluye inactivos**, con todos los campos. Mismos `query params` que el catálogo público más `activo` (`true` / `false` / omitido = todos) y `stock_max` (ver notas). Response paginado de objetos **Producto (detalle)**.

**Notas**
- `stock_max` trae los productos con ese `stock` o menos: con `0`, los agotados; con `5`, también los que tienen pocas unidades. Es un entero de `0` a `1000000`; vacío o con otro valor, `400`.
- Se combina con `en_stock`: `en_stock=true&stock_max=5` trae los que tienen de 1 a 5 unidades.

### `GET /admin/products/:id` · Admin

Un producto por `id` (incluye inactivos y su galería). Para precargar el formulario de edición. Response `200` — objeto **Producto (detalle)**.

En esta ruta y en las mutaciones por `id`: `400` si el `id` no es un uuid, `404` si no existe.

### `POST /products` · Admin

Crea un producto **completo**: sus datos, el modelo 3D y sus imágenes, en una sola operación. El `slug` se genera solo a partir del `nombre` (y se garantiza único); se puede pasar uno para sobreescribir.

Los archivos (el `.glb` y las imágenes) se suben **antes** —cada uno a su endpoint de subida, que devuelve una URL— y acá viajan como URLs. Esto lo orquesta el frontend: el admin llena un solo formulario y da guardar; el front sube los archivos, junta las URLs y manda este único request.

**Request**
```json
{
  "nombre": "Gorra Trucker Negra",
  "descripcion": "Gorra trucker de malla, ajuste snapback.",
  "precio": "15999.00",
  "stock": 12,
  "glb_url": "https://cdn…/gorra-trucker.glb",
  "imagenes": [
    { "url": "https://cdn…/1.webp", "alt": "Gorra trucker negra de frente", "orden": 0, "es_principal": true },
    { "url": "https://cdn…/2.webp", "alt": "Gorra trucker negra de costado", "orden": 1, "es_principal": false }
  ]
}
```

**Response** `201` — objeto **Producto (detalle)** (con `activo: true`, `destacado: false`).

**Notas**
- `glb_url` es obligatorio (el visor es el rasgo distintivo). La URL sale de `POST /uploads/model`.
- `imagenes` requiere **al menos una** (relación 1..* del modelo de datos: un producto no existe sin imagen). Cada URL sale de `POST /uploads/image`. El `alt` es obligatorio por imagen; `orden` y `es_principal` son opcionales.
- Exactamente una imagen es la portada (`es_principal`). Si no se marca ninguna, el backend toma la primera de la galería (la de menor `orden`); si se marca más de una, es `400`. Una imagen sin `orden` toma su posición en la lista.
- El producto y sus imágenes se crean en una sola transacción, así que nace cumpliendo el 1..* y puede quedar activo de una (sin estado intermedio).
- Validaciones del backend: `precio > 0`, `stock ≥ 0`. `400` si no cumplen. Topes: `precio` hasta `99999999.99` (lo que entra en la columna) y `stock` hasta `1000000`. `glb_url` y las `url` de las imágenes, `https`. Hasta 10 imágenes por producto.
- El `slug` autogenerado saca tildes y signos (`"Gorra Ñandú"` → `gorra-nandu`); si ya existe, suma `-2`, `-3`… Un `slug` pasado a mano solo lleva minúsculas, números y guiones, y si ya existe da `409` en vez de corregirse. `featured` está reservado (`400`): la ruta `GET /products/featured` taparía esa ficha.

### `PATCH /products/:id` · Admin

Edición parcial. Se mandan solo los campos a cambiar: `nombre`, `descripcion`, `precio`, `stock`, `glb_url` y `activo`, con las mismas validaciones que en el POST. Response `200` — objeto **Producto (detalle)**.

**Notas**
- Las imágenes no se editan acá sino con los endpoints de la galería (más abajo), y el `slug` no se edita nunca: la URL queda estable. Mandar `imagenes` o `slug` es `400`.
- `descripcion: null` borra la descripción; el resto de los campos no acepta `null`.
- `activo: false` es una baja, igual que el `DELETE`: también saca el flag `destacado`.

### `DELETE /products/:id` · Admin

**Baja lógica:** setea `activo = false`, no borra la fila (así no se rompen las órdenes que ya compraron ese producto; ver modelo de datos). Si era el destacado, le saca el flag. Para reactivarlo: `PATCH { "activo": true }`, que no lo vuelve a destacar. Response `204`.

### `PUT /products/featured` · Admin

Elige el producto destacado de la landing. Se modela como un **recurso único** (el "espacio destacado"), que hace juego con el `GET /products/featured` que lo lee.

**Request**
```json
{ "product_id": "…" }
```

**Response** `200` — el producto que quedó destacado (con `destacado: true`).

**Notas**
- Reemplaza al destacado anterior en la misma operación (regla de "uno solo por alcance"; ver modelo de datos).
- Solo acepta un producto **activo**. `409` (o `404`) si el producto no existe o está inactivo.
- **No hay `DELETE`.** "Vaciar el destacado a propósito" no es una operación que tenga sentido en esta app: la landing es *sobre* mostrar un producto en 3D, así que dejarla sin destacado nunca es un objetivo. El estado vacío se alcanza solo como consecuencia (ver `GET /products/featured`), no con un botón.
- Al dar de baja un producto (`DELETE /products/:id`), si era el destacado, el backend le saca el flag automáticamente, para no dejar en la landing algo que ya no se vende.

### Imágenes de la galería

Las imágenes iniciales van en el `POST /products` (ver arriba). Estos endpoints gestionan la galería **después**: agregar más imágenes, editarlas o borrarlas. El archivo se sube aparte a `POST /uploads/image` (que devuelve una URL); acá se maneja el registro (la URL más su metadata), no el binario.

#### `POST /products/:id/images` · Admin

Agrega **una imagen más** a un producto ya existente.

**Request**
```json
{ "url": "https://cdn…/3.webp", "alt": "Gorra trucker negra por detrás", "orden": 2, "es_principal": false }
```

**Response** `201` — objeto **ImagenProducto** (`{ id, url, alt, orden, es_principal }`).

**Notas**
- La `url` sale de `POST /uploads/image`. `alt` es obligatorio; `orden` y `es_principal` son opcionales.
- Si `es_principal` es `true`, el backend desmarca la portada anterior (una sola principal por producto).

#### `PATCH /products/:id/images/:imageId` · Admin

Edita `alt`, `orden` o `es_principal` (marcar una como principal desmarca la anterior). Response `200`.

#### `DELETE /products/:id/images/:imageId` · Admin

Borra la imagen (registro + archivo en R2). Response `204`. **No** deja borrar la última imagen de un producto: el modelo exige al menos una (1..*). Para quitar la última, se da de baja el producto.

---

## 6. Direcciones

Libreta de direcciones del cliente (autenticado). Sirve para **precargar** el formulario de checkout: la dirección principal se propone y el usuario la confirma o edita. El pedido guarda una **copia** de los datos (ver sección 8), así que la libreta es una comodidad, no un requisito del flujo de compra.

Objeto **Direccion**:
```json
{
  "id": "…",
  "es_principal": true,
  "calle": "Av. Siempre Viva",
  "numero": "742",
  "piso_depto": "3B",
  "localidad": "La Plata",
  "provincia": "Buenos Aires",
  "codigo_postal": "1900",
  "creado_en": "…",
  "actualizado_en": "…"
}
```

- `GET /addresses` — mis direcciones. Response `200` — arreglo de **Direccion**.
- `POST /addresses` — crear. Request: la Direccion sin `id`/timestamps (`piso_depto` opcional). Si `es_principal: true`, el backend desmarca la anterior. Response `201`.
- `PATCH /addresses/:id` — editar (incluye marcar principal). Response `200`.
- `DELETE /addresses/:id` — borrar. No afecta a órdenes ya hechas (guardan copia). Response `204`.

---

## 7. Carrito

Un carrito por usuario (relación 1:1; ver modelo de datos). El backend lo crea solo la primera vez que se accede. Autenticado, salvo `POST /cart/quote`.

El carrito de un visitante no se guarda en la base: vive en su navegador, que recuerda solo qué productos y cuántas unidades. `quote` le pone los precios y `merge` lo pasa a la cuenta cuando ingresa.

El **precio no se guarda** en el ítem: se lee del producto en tiempo real y el backend calcula los subtotales y el total en cada respuesta (se congela recién al pasar a orden).

Objeto **Carrito**:
```json
{
  "id": "…",
  "items": [
    {
      "id": "…",
      "producto": {
        "id": "…",
        "nombre": "Gorra Trucker Negra",
        "slug": "gorra-trucker-negra",
        "precio": "15999.00",
        "imagen_principal": { "url": "…", "alt": "…" },
        "stock": 12
      },
      "cantidad": 2,
      "subtotal": "31998.00"
    }
  ],
  "total": "31998.00",
  "actualizado_en": "…"
}
```

**Notas**
- `items` viene ordenado por el nombre del producto: cambiar una cantidad no mueve la línea de lugar. Vacío es `items: []` con `total: "0.00"`.
- `imagen_principal` es la misma portada que en la card del catálogo.
- Los ítems de un producto dado de baja no aparecen ni cuentan en el `total`. La fila no se borra: si el producto se reactiva, la línea vuelve con su cantidad.
- `actualizado_en` es la última vez que cambió un ítem (ver modelo de datos). Leer el carrito no lo mueve.

### `GET /cart` · Autenticado
Devuelve mi carrito (lo crea vacío si no existe). Response `200` — objeto **Carrito**.

### `POST /cart/items` · Autenticado
Agrega un producto. Si ya está en el carrito, **suma** a la cantidad existente (el par `carrito_id + producto_id` es único; ver modelo de datos).

**Request**
```json
{ "producto_id": "…", "cantidad": 1 }
```
**Response** `200` — el **Carrito** actualizado.

**Notas**
- `cantidad` es un entero `≥ 1`; si no, `400`. Un `0` no quita el ítem: para eso está el `DELETE`.
- `400` si `producto_id` no es un uuid; `404` si el producto no existe o está dado de baja.
- Valida contra el `stock` disponible: `409` si la cantidad resultante —la que había más la nueva— lo supera. El mensaje nombra el producto y no dice cuántas unidades quedan.

### `PATCH /cart/items/:id` · Autenticado
Setea la cantidad de un ítem (no suma, reemplaza).

**Request**
```json
{ "cantidad": 3 }
```
**Response** `200` — el **Carrito** actualizado. `409` si supera el stock.

**Notas**
- `cantidad` con la misma regla que en el `POST`. `400` si el `id` no es un uuid.
- `404` si el ítem no existe, no es de este carrito o su producto está dado de baja. No es `403`: no se le confirma a nadie que ese `id` existe.

### `DELETE /cart/items/:id` · Autenticado
Quita el ítem. Response `200` — el **Carrito** actualizado.

**Notas**
- `400` si el `id` no es un uuid; `404` si el ítem no existe o no es de este carrito.
- Un ítem oculto por la baja de su producto sí se puede quitar.

### `POST /cart/quote` · Público
Devuelve los precios, subtotales y total del momento para las líneas que recibe. No guarda nada.

**Request**
```json
{ "items": [ { "producto_id": "…", "cantidad": 2 } ] }
```
**Response** `200`
```json
{
  "items": [ { "producto": { … }, "cantidad": 2, "subtotal": "31998.00" } ],
  "total": "31998.00"
}
```

**Notas**
- `producto` lleva los mismos campos que en el **Carrito** e `items` viene ordenado igual, por nombre. No hay `id` ni `actualizado_en`: no es un carrito guardado.
- Un producto que no existe o está dado de baja se omite, sin error, y no cuenta en el `total`.
- No valida el `stock`: la línea que lo supera vuelve igual, con el `stock` del producto para poder avisarlo.
- `400` si `items` no es una lista, trae más de 50 productos o repite alguno, si un `producto_id` no es un uuid o si una `cantidad` no es un entero entre 1 y 1.000.000. Una lista vacía es válida.

### `POST /cart/merge` · Autenticado
Pasa a mi carrito las líneas que armé como visitante. Mismo request que `POST /cart/quote`, con las mismas reglas.

**Response** `200` — el **Carrito** actualizado.

**Notas**
- Si un producto ya estaba en el carrito, queda la **cantidad más alta** de las dos: no suma ni baja. Por eso repetir el pedido no duplica nada.
- Un producto que no existe o está dado de baja se ignora.
- No valida el `stock`: la línea que lo supera entra igual y `POST /cart/purchase` la rechaza con `409`.

### `POST /cart/purchase` · Autenticado
Compra simulada del MVP: descuenta del stock las unidades de cada ítem y vacía el carrito. No crea una orden ni cobra nada. Sin body.

**Response** `200`
```json
{
  "compra": { "id": "…", "items": [ … ], "total": "53998.00", "actualizado_en": "…" },
  "carrito": { "id": "…", "items": [], "total": "0.00", "actualizado_en": "…" }
}
```

**Notas**
- `compra` es el **Carrito** tal como se compró, con sus ítems, subtotales y total (el `stock` de cada producto es el de antes de descontar); `carrito` es el mismo **Carrito**, ya vacío.
- Todo o nada: `409` si algún ítem supera el stock, con el mismo mensaje que al agregar, y no se descuenta ninguno. `400` si el carrito está vacío.
- Vacía el carrito entero: los ítems ocultos por la baja de su producto no se compran, pero también se quitan.
- Ocupa el lugar del flujo de pago de la sección 8 mientras no exista: ahí el stock se descuenta y el carrito se vacía recién al confirmarse el pago.

---

## 8. Órdenes y checkout

### Flujo de pago (para alinear front y back)

Mercado Pago **Checkout Pro por redirección**. La secuencia:

1. El frontend llama a `POST /orders` con los datos de envío.
2. El backend valida el carrito y el stock, crea la **Orden** en estado `PENDIENTE`, congela los ítems (snapshot de precio y nombre), crea la **preferencia** en Mercado Pago y devuelve el `init_point` (URL de pago). **El stock todavía no se descuenta.**
3. El frontend **redirige** al usuario al `init_point`. El usuario paga en el sitio de Mercado Pago.
4. Al terminar, Mercado Pago **redirige de vuelta** a una página del frontend (las `back_urls`: éxito / error / pendiente). **Esas páginas son rutas del frontend, no endpoints de esta API.**
5. En paralelo, Mercado Pago llama al **webhook** (`POST /webhooks/mercadopago`, server-to-server). Ahí el backend confirma el pago, pasa la orden a `PAGADA`, **descuenta el stock** y setea `pagada_en`.
6. La página de retorno del frontend consulta `GET /orders/:id` para mostrar el estado actualizado (puede necesitar reintentar unos segundos hasta que llegue el webhook).

> **Clave:** la confirmación viene por el webhook, no por el retorno del usuario. El estado real de la orden se lee siempre de `GET /orders/:id`.

Objeto **Orden (detalle)**:
```json
{
  "id": "…",
  "estado": "PENDIENTE",
  "total": "31998.00",
  "items": [
    {
      "id": "…",
      "producto_id": "…",
      "nombre_producto": "Gorra Trucker Negra",
      "precio_unitario": "15999.00",
      "cantidad": 2,
      "subtotal": "31998.00"
    }
  ],
  "envio": {
    "calle": "Av. Siempre Viva",
    "numero": "742",
    "piso_depto": "3B",
    "localidad": "La Plata",
    "provincia": "Buenos Aires",
    "codigo_postal": "1900",
    "telefono": "2211234567"
  },
  "mp_preference_id": "…",
  "mp_payment_id": null,
  "creado_en": "…",
  "actualizado_en": "…",
  "pagada_en": null
}
```

`estado` ∈ `PENDIENTE` · `PAGADA` · `RECHAZADA` · `CANCELADA` (ver modelo de datos). `nombre_producto` y `precio_unitario` son *snapshots* congelados; los datos de `envio` también son una copia, no una referencia a la libreta.

### `POST /orders` · Autenticado

Checkout: arma la orden desde el carrito y crea la preferencia de pago.

**Request**
```json
{
  "envio": {
    "calle": "Av. Siempre Viva",
    "numero": "742",
    "piso_depto": "3B",
    "localidad": "La Plata",
    "provincia": "Buenos Aires",
    "codigo_postal": "1900",
    "telefono": "2211234567"
  }
}
```

**Response** `201`
```json
{
  "order": { /* Orden (detalle) en estado PENDIENTE */ },
  "preference_id": "…",
  "init_point": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=…"
}
```

**Notas**
- `telefono` es obligatorio (`envio_telefono` en el modelo). `piso_depto` opcional.
- El front puede precargar `envio` desde la dirección principal (`GET /addresses`), pero lo que se manda acá es lo que queda en la orden.
- `400` si el carrito está vacío. `409` si algún ítem ya no tiene stock suficiente (con el detalle de cuál).
- El carrito se vacía recién cuando la orden pasa a `PAGADA` (así, si el pago falla, el usuario reintenta sin recargar el carrito).

### `GET /orders` · Autenticado

Mis órdenes, paginadas, en formato *card*.

**Response** `200`
```json
{
  "data": [
    { "id": "…", "estado": "PAGADA", "total": "31998.00", "cantidad_items": 2, "creado_en": "…" }
  ],
  "meta": { "page": 1, "limit": 20, "total": 3, "total_pages": 1 }
}
```

### `GET /orders/:id` · Autenticado / Admin

Detalle de una orden. Accesible por su **dueño** o por un **admin**. La usa la página de retorno del checkout para mostrar el estado. Response `200` — objeto **Orden (detalle)**. `404` si no existe o no es del usuario (y no es admin).

---

## 9. Webhook de Mercado Pago

### `POST /webhooks/mercadopago` · Mercado Pago (server-to-server)

Lo llama Mercado Pago cuando cambia el estado de un pago, **no el frontend**. El backend consulta el pago en la API de Mercado Pago, traduce su estado al `EstadoOrden` interno (no es un espejo uno a uno; ver modelo de datos) y actualiza la orden:

- pago aprobado → `PAGADA`, guarda `mp_payment_id`, setea `pagada_en`, **descuenta el stock**, vacía el carrito.
- pago rechazado → `RECHAZADA`.
- abandono / preferencia vencida → `CANCELADA`.

**Notas**
- Debe ser **idempotente**: Mercado Pago puede reenviar la misma notificación. Reprocesar no debe descontar stock dos veces.
- Se valida la **firma** de Mercado Pago para asegurar que la llamada es legítima.
- El endpoint es público (lo llama un servidor externo), pero protegido por esa validación. Responde rápido (`200`/`204`).

---

## 10. Administración: órdenes y métricas

### `GET /admin/orders` · Admin

Todas las órdenes, paginadas. Acepta `?estado=PAGADA` para filtrar.

**Response** `200`
```json
{
  "data": [
    {
      "id": "…",
      "usuario": { "id": "…", "nombre": "Juan", "apellido": "Pérez", "email": "juan@mail.com" },
      "estado": "PAGADA",
      "total": "31998.00",
      "creado_en": "…",
      "pagada_en": "…"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 15, "total_pages": 1 }
}
```

El detalle de una orden se lee con `GET /orders/:id` (el admin tiene acceso).

### `GET /admin/metrics` · Admin

Métricas mínimas del dashboard. Las ventas se calculan sobre `pagada_en` (para "ventas del mes" importa cuándo se pagó, no cuándo se creó; ver modelo de datos).

**Response** `200`
```json
{
  "ventas_del_mes": "154999.00",
  "ordenes_pagadas_mes": 12,
  "productos_sin_stock": 1
}
```

**Notas**
- Tres métricas, tres preguntas: cuánto factura la tienda este mes, cuántas ventas, y si hay algo para atender. `ventas_del_mes` suma el `total` de las órdenes `PAGADA` con `pagada_en` en el mes actual (única plata que de verdad entró); `ordenes_pagadas_mes` las cuenta; `productos_sin_stock` cuenta los productos activos con `stock = 0` (lo único accionable: reponer o dar de baja).
- No hay métricas de logística porque `EstadoOrden` no las modela (no existe "enviada"/"entregada"): la única palanca operativa del MVP es el stock.
- Lo demás —producto más vendido, series de tiempo, comparativas contra el mes anterior, ticket promedio, stock bajo con umbral— queda para las **métricas avanzadas de la segunda etapa**.

---

## 11. Qué NO es un endpoint de esta API

Para evitar confusiones al implementar:

- **Las `back_urls` de Mercado Pago** (éxito / error / pendiente) son **páginas del frontend**, no rutas del backend. Ahí se aterriza tras pagar; desde ahí se consulta `GET /orders/:id`.
- **El deploy en Vercel** es automático al hacer push (función nativa de Vercel), no una llamada a la API.
- **El logout** es del lado del cliente (descartar el token).
- **Servir imágenes y `.glb`** lo hace Cloudflare R2 por URL directa; la API solo devuelve esas URLs.

---

*El contrato es el acuerdo entre front y back: cualquier cambio de forma se refleja acá antes de tocar código, y se propaga al plan y al modelo de datos si corresponde.*

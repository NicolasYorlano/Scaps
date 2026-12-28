# Deuda técnica — Scaps

Decisiones que sabemos que no son la mejor solución posible y que se tomaron así, a conciencia, para llegar al MVP.

**Toda la deuda de este archivo se salda después del MVP** (salida: 8 de octubre de 2026). Durante los sprints no se toca: el tiempo va al alcance comprometido.

Cada entrada apunta a dónde se decidió. La fuente de verdad sigue siendo ese documento; esto es el índice.

---

## Token de sesión en `localStorage`

**Hoy:** el JWT se guarda en `localStorage` y viaja en el header `Authorization`.

**Lo correcto:** cookie `httpOnly` con esquema *access + refresh*.

**Por qué no ahora:** con el frontend en Vercel y el backend en Render —dominios distintos— exige `SameSite=None`, CORS con credenciales y manejo de CSRF, y no hay dominio propio para evitarlo. El riesgo se acota con el vencimiento corto del token (2 horas) y con que la app no renderiza contenido cargado por usuarios.

**Decidido en:** [Contrato de API](contrato-api/Contrato_de_API_Scaps.md), sección 1 · backlog del Sprint 1, tarjeta *"Registro, login y datos del usuario actual"*.

---

## Optimización de peticiones asíncronas

**Hoy:** `useApiQuery` es un hook propio de ~50 líneas construido sobre `fetch`, y le faltan dos cosas.

- **No cancela.** Cuando una pantalla se desmonta o cambia de ruta, descarta la respuesta con un flag (`active`) pero el request sigue viajando hasta el final. El flag evita la *race condition* visible —que una respuesta vieja pise la pantalla—; lo que queda es desperdicio de red.
- **No gestiona el estado del servidor.** Sin caché: solo el catálogo y la ficha recuerdan su última respuesta (opción `keep`), para verse al instante al volver, y aun así la vuelven a pedir; el resto de las pantallas pide todo de nuevo. Sin reintentos automáticos ante un fallo puntual —lo que en Render, que tarda entre 30 y 60 segundos en despertar, es justo lo que más se nota— y sin deduplicación, así que dos componentes que piden el mismo dato disparan dos requests.

**Lo correcto:** migrar la capa de red a [TanStack Query](https://tanstack.com/query). Resuelve la cancelación por su cuenta —le pasa un `signal` a la función de fetch— y encima suma caché, reintentos y deduplicación, que es lo que un hook propio no va a cubrir sin volverse una librería en miniatura. Si se hace esto, **el parche de abajo deja de tener sentido**: no hay que implementarlo.

**Parche, si hace falta antes:** `AbortController` y su `signal` dentro del `useEffect` de `useApiQuery`. Cubre solo la cancelación, no el resto. Es la solución barata si el problema aprieta antes de que haya tiempo para la migración.

**Por qué no ahora:** lo que falta no produce un bug visible, y las dos salidas son caras en el momento equivocado. TanStack es una dependencia nueva y el plan fija *stack mínimo* (principio 5: solo entra la tecnología que aporta un valor claro), así que su adopción es una decisión de equipo, no un detalle de implementación; además obliga a tocar todas las pantallas que ya consumen el hook.

**Dos trampas, valen para las dos salidas:**

- Un request abortado entra por el `catch` del `fetch` en `apps/web/src/lib/api.ts`, que hoy traduce todo a *"No se pudo conectar con el servidor"*. Sin detectar el `AbortError`, navegar entre pantallas va a mostrar un error de conexión falso.
- Cancelar no es poner un timeout. Render tarda entre 30 y 60 segundos en despertar: un corte por tiempo rompería la primera llamada del día.

**Decidido en:** revisión del cliente HTTP del frontend (Sprint 1).

---

## API sin rate limiting

**Hoy:** ningún endpoint limita cuántas peticiones acepta de un mismo cliente. `POST /auth/login` y `POST /auth/register` se pueden llamar sin tope.

**Lo correcto:** [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting), con un límite global holgado y uno más estricto sobre los endpoints de autenticación.

**Por qué no ahora:** hasta la salida a producción no hay tráfico real —el consumo es el del equipo y el de la demo—, así que el límite no protegería de nada y suma una dependencia, en contra del principio de stack mínimo del plan. Mientras tanto el riesgo queda acotado: la fuerza bruta contra una clave choca con el mínimo de 8 caracteres y con el costo del hash (bcrypt en 10 rondas, ~75 ms por intento, unos 13 por segundo), y la enumeración de emails ya está cerrada por los dos canales —el mensaje de error es idéntico para email inexistente y clave incorrecta, y desde el arreglo del hash de descarte el tiempo de respuesta también—.

**Decidido en:** revisión de la tarjeta *"[auth] Registro, login y datos del usuario actual"* (Sprint 1).

---

## Sin inicio de sesión con Google

**Hoy:** la única forma de entrar es email y contraseña contra nuestra base. No hay login con proveedores externos.

**Lo correcto:** sumar *"Ingresá con Google"* mediante **OpenID Connect** (la capa de identidad sobre OAuth 2.0; OAuth solo autoriza, no autentica). El backend valida el `id_token` que firma Google y, a partir de ahí, emite **nuestro** JWT como hasta ahora: el resto de la autenticación —guards, `@Roles`, `GET /auth/me`— no cambia.

**Por qué no ahora:** no está en el contrato de API ni en el alcance comprometido del MVP, y no es un agregado aislado: `Usuario.password` es obligatorio en el esquema y una cuenta de Google no tiene contraseña, así que pide migración. Además hay que decidir qué pasa cuando un email ya registrado con contraseña entra por Google —unir las cuentas exige verificar `email_verified`, o se abre un robo de cuenta— y eso es una decisión de producto, no un detalle de implementación.

**Decidido en:** consulta sobre el alcance de la autenticación, septiembre de 2026.

---

## Sin restablecimiento de contraseña

**Hoy:** quien olvida su contraseña no puede recuperar la cuenta. No hay endpoint, pantalla ni envío de emails, y el login no ofrece *"¿Olvidaste tu contraseña?"*: la única salida es registrarse de nuevo con otro email. La excepción es el admin, porque `npm run seed` vuelve a sincronizar su contraseña con `ADMIN_PASSWORD` (y, de paso, devuelve los productos de demo a sus valores del seed).

**Lo correcto:** restablecimiento por email, en dos pasos. `POST /auth/forgot-password` recibe el email y, si la cuenta existe, envía un enlace con un token aleatorio de un solo uso y vencimiento corto, del que la base guarda solo el hash. `POST /auth/reset-password` recibe ese token y la contraseña nueva, y lo consume. En el frontend, el enlace en el login y dos pantallas: pedir el enlace y elegir la contraseña nueva.

**Por qué no ahora:** no está en el contrato de API ni en el alcance comprometido del MVP, y no es un agregado aislado: exige enviar emails. Eso pide un proveedor de correo transaccional —una dependencia nueva, en contra del principio de stack mínimo del plan— y un dominio propio para que esos correos no terminen en spam, que hoy no hay. Mientras la tienda sea una demo sin checkout ni órdenes, lo único que se pierde con una cuenta es su carrito.

**Tres trampas:**

- `forgot-password` tiene que responder igual, en texto y en tiempo, exista o no el email. Si no, reabre la enumeración de cuentas que el login ya cerró.
- Depende de la entrada *API sin rate limiting*: un endpoint que envía emails sin tope sirve para inundar una casilla ajena y agotar la cuota del proveedor.
- Cambiar la contraseña no cierra las sesiones abiertas: el JWT no tiene estado en el servidor, así que un token ya emitido sigue valiendo hasta su vencimiento (2 horas).

**Decidido en:** revisión de UX de las pantallas de login y registro, octubre de 2026.

---

## Gorras de fondo de la landing

**Hoy:** las tres gorras que acompañan a la destacada son imágenes fijas (`fondo-*.webp`), de los cuatro productos del seed y elegidas por slug. Un producto nuevo no aparece atrás hasta que alguien suma su imagen. Mientras carga el 3D no se muestra ninguna imagen de la destacada: el plato espera con un spinner.

**Lo correcto:** que salgan del catálogo: una imagen por producto, generada al subir el `.glb`. Con esa misma imagen se podría mostrar la destacada desde el primer instante, en lugar del spinner.

**Por qué no ahora:** pide un campo nuevo en el modelo de datos y en el contrato de API, y generar la imagen al cargar un producto, que es parte del dashboard.

**Una trampa:** cada lugar de atrás mira al centro desde un ángulo distinto, así que una sola imagen por producto no alcanza para los tres. Hoy la Danlyvostok tiene una por lugar.

**Decidido en:** revisión de UX de la landing, octubre de 2026.

---

## Fotos de producto en un solo tamaño

**Hoy:** cada foto existe en un único archivo de 1200 × 1200 px (entre 15 y 73 kB) y ese mismo archivo se usa en todas las pantallas: la ficha, las cards del catálogo (de 163 a 434 px de ancho) y las líneas del carrito y del pedido (de 56 a 88 px).

**Lo correcto:** que cada pantalla pida un tamaño acorde, con `srcset` y `sizes` en `<ProductImage>`. La salida que no toca la API, el contrato ni la base es el [optimizador de imágenes de Vercel](https://vercel.com/docs/image-optimization) delante de R2: se habilita con la clave `images` de `apps/web/vercel.json` y cada variante se pide a `/_vercel/image?url=…&w=…&q=…`.

**Por qué no ahora:** no produce un error visible, toca todas las pantallas con fotos y hay que medirlo en el catálogo, que es donde rinde: doce cards bajan unos 600 kB. En el carrito el ahorro es chico, porque las fotos suelen venir de la caché.

**Tres trampas:**

- `/_vercel/image` no existe en local: en desarrollo hay que seguir usando la URL original.
- El plan gratuito incluye 5.000 transformaciones por mes. Pasado el límite, las imágenes nuevas responden `402`: conviene que `<ProductImage>` vuelva a la original si la variante falla.
- El optimizador solo acepta los anchos listados en `sizes` y los orígenes de `remotePatterns`. Un ancho o un dominio que no esté declarado da error.

**Decidido en:** revisión de UX del carrito, octubre de 2026.

---

## Imágenes sin comprimir en el backend

**Hoy:** `POST /uploads/image` guarda la imagen tal cual llega: el formato, el tamaño en píxeles y el peso que traiga, hasta el tope de 2 MB. Una foto de celular en JPG pesa decenas de veces más que las del seed (1200 × 1200 px en WebP, entre 15 y 73 kB), y esa misma foto es la que bajan después el catálogo, la ficha y el carrito.

**Lo correcto:** que el backend la normalice al subirla, como ya prevé el contrato al elegir la subida por el backend: llevarla a WebP y a un tamaño máximo (el de las fotos del seed) antes de mandarla a R2, con una librería de imágenes como [sharp](https://sharp.pixelplumbing.com).

**Por qué no ahora:** el Sprint 4 admite una sola librería nueva, el cliente de S3, y sharp sería otra. Mientras el único que sube es el admin, alcanza con que prepare las fotos antes, como se prepararon las del seed.

**Dos trampas:**

- sharp trae un binario nativo por sistema operativo: el `package-lock.json` que genera una máquina con Windows puede no traer el de Linux que necesita Render.
- Al convertir a WebP cambia la extensión y el `ContentType`, que hoy salen del tipo que manda el navegador.

**Decidido en:** backlog del Sprint 4, *"Antes de arrancar"* · tarjeta *"[dashboard] Subida de archivos a R2 en la API"*.

---

## Archivos huérfanos en R2

**Hoy:** lo que se sube a R2 y no termina en un producto queda en el bucket para siempre. Pasa cuando el admin sube el `.glb` y las fotos y después cancela el alta, cuando un guardado de la edición se corta con archivos ya subidos y después descarta los cambios o sale, cuando reemplaza el `.glb` de un producto (el anterior no se borra) y cuando falla R2 al borrar el archivo de una imagen que ya se sacó de la galería.

**Lo correcto:** una limpieza periódica que liste la carpeta del entorno (`STORAGE_KEY_PREFIX`), la compare con las URLs que hay en la base (`Producto.glb_url` y `ProductoImagen.url`) y borre lo que no aparezca en ninguna.

**Por qué no ahora:** con un solo admin y pocos productos, lo que se junta son unos megas, y el plan gratuito de R2 incluye 10 GB. Lo que se acumula en `dev/` probando se vacía de una vez desde el panel de Cloudflare.

**Dos trampas:**

- Cada limpieza ve una sola base, y los archivos los comparten varias. Las fotos y los modelos del seed, en la raíz, los usan producción y todas las bases de desarrollo: quedan fuera por estar fuera de la carpeta. Pero `dev/` también es compartida, por todo el equipo con bases distintas, así que ahí la limpieza borraría lo que suben los demás: solo tiene sentido en `prod/`.
- Un archivo recién subido todavía no está en la base mientras el admin completa el alta: hay que dejar fuera los de las últimas horas o la limpieza le borra la subida en curso.

**Decidido en:** backlog del Sprint 4, *"Antes de arrancar"* · tarjeta *"[dashboard] Subida de archivos a R2 en la API"*.

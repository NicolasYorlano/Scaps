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

## El registro no comprueba de quién es el email

**Hoy:** `POST /auth/register` crea la cuenta con cualquier email, sin comprobar que sea de quien la crea. Tiene dos consecuencias:

- Quien lo escribe mal no puede recuperar su contraseña: el enlace le llega a otra persona, o a nadie.
- Con cuentas inventadas se pueden gastar los 500 correos por día que deja mandar Gmail, y hasta el día siguiente nadie recupera la suya. El límite por IP y la espera de 5 minutos por cuenta lo frenan, no lo impiden.

**Lo correcto:** confirmar el email al registrarse, con un enlace como el de recuperar la contraseña. Eso resuelve lo primero. Para lo segundo hace falta además un tope por día, por cuenta y por IP: la confirmación también manda un correo por cuenta.

**Por qué no ahora:** pide otro campo en el modelo de datos y otro endpoint en el contrato, y suma un paso justo antes de la primera compra. Mientras la tienda sea una demo sin pagos ni envíos, lo único que se pierde con una cuenta es su carrito.

**Una trampa:** las cuentas que ya existen quedarían sin confirmar, y hay que decidir qué pasa con ellas. A las que ingresan con Google no hace falta pedírselo: su email ya lo comprobó Google.

**Decidido en:** implementación de recuperar la contraseña, diciembre de 2026.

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

# Scaps

E-commerce de gorras con visor de productos en 3D.

El repositorio es un **monorepo** con dos aplicaciones:

- **`apps/web`** — frontend en React + Vite + TypeScript + Tailwind
- **`apps/api`** — backend en NestJS + TypeScript

---

## Requisitos

- **Node 22.12 o superior** (el equipo trabaja con Node 24)
- **npm** — viene incluido con Node

Para ver qué versión tenés instalada:

```bash
node --version
```

---

## Instalación

```bash
git clone https://github.com/NicolasYorlano/Scaps.git
cd Scaps
npm install
```

> **Importante:** corré `npm install` desde la **raíz del repositorio**, no dentro de `apps/web` ni de `apps/api`.
> El proyecto usa npm workspaces: una sola instalación desde la raíz resuelve las dependencias de las dos aplicaciones.

---

## Variables de entorno

Cada aplicación tiene un archivo `.env.example` con las variables que usa. Para configurarlas, copiá cada uno a un `.env`:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Los archivos `.env` están ignorados por git y **nunca deben subirse al repositorio**.

Para desarrollar tenés que completar `DATABASE_URL`, con la cadena de tu base de Neon (ver la sección siguiente), y `ADMIN_EMAIL` / `ADMIN_PASSWORD`, las credenciales del admin que crea el seed. Si además vas a correr los tests, sumá `DATABASE_URL_TEST`. Las de Mercado Pago todavía no se usan.

También las seis de almacenamiento (`STORAGE_*`), con las que la API sube los archivos del panel a Cloudflare R2: sin ellas no arranca, ni para correr los tests. Las credenciales son las del token de desarrollo, `scaps-api-dev`, y te las pasa por mensaje privado quien administra la cuenta de Cloudflare. `STORAGE_KEY_PREFIX` va en `dev/`: todo lo que subas probando queda en esa carpeta del bucket, que se puede vaciar desde el panel de Cloudflare sin tocar los archivos de producción.

Y las dos del ingreso con Google, sin las que tampoco arranca: `GOOGLE_CLIENT_ID` ya viene completa en el ejemplo, y `GOOGLE_CLIENT_SECRET` te la pasa por mensaje privado quien administra el proyecto de Google Cloud (ver [Ingreso con Google](#ingreso-con-google-google-cloud)).

Las tres de los correos (`GMAIL_*`) van vacías: en tu máquina el correo no sale y se muestra en la consola de la API, con su enlace. Ese enlace se arma con `FRONTEND_URL`, que ya viene completa en el ejemplo y sin la que la API no arranca.

Las dos del frontend ya vienen completas en su ejemplo. Sin `VITE_GOOGLE_CLIENT_ID`, el botón de Google no aparece.

---

## Base de datos

Las bases corren en [Neon](https://neon.com); no se instala Postgres en ninguna máquina.

- **Desarrollo:** una base por integrante, descartable. Cada uno crea la suya.
- **Producción:** una sola compartida, `scaps-prod`. Nadie la usa desde local.

### Crear tu base de desarrollo

Se hace una sola vez.

**1.** Creá una cuenta gratuita en [neon.com](https://neon.com) (no pide tarjeta). El alta te lleva directo a la pantalla del primer proyecto: **ese proyecto es tu base de desarrollo**, no busques un botón de "crear proyecto" después.

**2.** Completá esa pantalla así:

| Campo | Valor |
|---|---|
| Project name | `scaps-dev-nico`, `scaps-dev-pablo`,  o `scaps-dev-mauro` |
| Postgres version | **18** — siempre 18, aunque aparezca una más nueva |
| Region | La más cercana a Argentina (São Paulo si está). **No se puede cambiar después.** |
| Database name | El que viene por defecto (`neondb`) |

> La versión tiene que coincidir con la de producción y la del resto del equipo. Si se desparejan, aparecen errores que solo le pasan a uno.
>
> La región, en cambio, no: a tu base la consulta la API que levantás en tu máquina, desde Argentina, y a `scaps-prod`, la API de Render, en Virginia (`us-east-1`). Cada base va cerca de quien la consulta.

**3.** En el panel de Neon, abrí **Connect to your database**, copiá la connection string con el botón **Copy snippet** y pegala en `apps/api/.env` como `DATABASE_URL`.

> Dejá el interruptor **Connection pooling apagado**. Las migraciones de Prisma no funcionan sobre la conexión pooled (la que agrega `-pooler` al host).
>
> Copiá con **Copy snippet**, no seleccionando el texto a mano: en pantalla la contraseña aparece enmascarada con asteriscos.

**4.** Creá las tablas, **desde `apps/api`**:

```bash
cd apps/api
npx prisma migrate dev
```

**5.** Cargá los datos de demo (el admin y los cuatro productos), también desde `apps/api`:

```bash
npm run seed
```

El admin sale de `ADMIN_EMAIL` y `ADMIN_PASSWORD`: los admins no se crean por la API, este es el único camino. Se puede correr todas las veces que quieras sin duplicar nada, pero cada corrida pisa la clave del admin y los datos de los productos de demo con lo que dicen tu `.env` y el script.

Para ver las tablas: `npx prisma studio`. Para rehacer tu base desde cero: `npx prisma migrate reset`, que borra todo, aplica las migraciones y corre el seed. Los dos, también desde `apps/api`.

> ⚠️ La cadena incluye tu contraseña. No la pegues en el chat del equipo ni la subas al repositorio.

### Crear tu base de test

Solo si vas a correr los tests. También se hace una sola vez, y **no** hace falta otro proyecto de Neon: alcanza con una rama del que ya tenés.

**1.** En el panel de Neon, entrá a **Branches** y creá una con **Create branch**. Nombrala `test`, para que se lea igual que la variable. Sale con el esquema ya puesto, porque lo hereda de la rama padre. El plan gratuito permite 10 por proyecto.

> En ese mismo diálogo, cambiá **Auto-delete** a **Never**: viene en *After 1 day*. Si lo dejás, la rama desaparece mañana y los tests empiezan a fallar con un error de conexión que no dice que el problema es ese.

**2.** Copiá su connection string igual que antes —con **Copy snippet** y *connection pooling* apagado— y pegala en `apps/api/.env` como `DATABASE_URL_TEST`.

**Por qué una base aparte y no la de desarrollo.** Una prueba automática tiene que dar el mismo resultado siempre, y para eso arranca de un estado conocido: los tests borran los datos que tocan antes de empezar. Si apuntaran a tu base de desarrollo, te la vaciarían en cada corrida. Y si dos personas apuntaran a la misma, correr los tests a la vez las haría fallar a las dos.

Si la variable falta, o si es igual a `DATABASE_URL`, los tests cortan al arrancar con un error en vez de tocar nada.

### Cuando llega una migración nueva

Si al bajar `main` aparece una carpeta nueva en `apps/api/prisma/migrations`, aplicala en tu base, desde `apps/api`:

```bash
npx prisma migrate dev
```

De paso regenera el cliente de Prisma. Sin esto, la API da error al usar la tabla que cambió.

Si tenés la base de test, en el panel de Neon entrá a la rama `test` y elegí **Reset from parent**: la vuelve a copiar de tu base de desarrollo, ya con la migración.

### Regla del equipo

La estructura de la base se cambia **únicamente** editando `apps/api/prisma/schema.prisma` y generando una migración. Nunca a mano desde el panel de Neon, pgAdmin o DBeaver: un cambio hecho a mano no queda en el repo, el resto del equipo no lo tiene y la próxima migración puede pisarlo.

Para mirar o editar **datos**, cualquier herramienta sirve.

---

## Levantar el proyecto

Cada aplicación se levanta por separado, **cada una en su propia terminal**.

### Frontend

```bash
npm run dev -w @scaps/web
```

Queda disponible en **http://localhost:5173**.

### Backend

```bash
npm run start:dev -w @scaps/api
```

Queda escuchando en **http://localhost:3000**.

Todas las rutas cuelgan del prefijo `/api`. Para comprobar que responde, abrí **http://localhost:3000/api/health**: tiene que devolver `{"status":"ok"}`.

---

## Otros comandos

Desde la raíz, para todo el repositorio:

| Comando | Qué hace |
|---|---|
| `npm run lint` | Revisa el código de las dos aplicaciones |
| `npm run format` | Formatea el código con Prettier |

Para una aplicación en particular:

| Comando | Qué hace |
|---|---|
| `npm run build -w @scaps/web` | Compila el frontend |
| `npm run build -w @scaps/api` | Compila el backend |
| `npm test -w @scaps/api` | Todos los tests del backend (unitarios y end-to-end) |
| `npm run test:e2e -w @scaps/api` | Solo los end-to-end |
| `npm run seed -w @scaps/api` | Carga el admin y los productos de demo en tu base |

---

## Despliegue

### Backend (Render)

La API en producción está en **https://scaps-api-770j.onrender.com**. Para comprobar que responde: [`/api/health`](https://scaps-api-770j.onrender.com/api/health).

Se despliega sola con cada push a `main` que toque `apps/api/**`, `package.json` o `package-lock.json`. El build aplica las migraciones pendientes en `scaps-prod`, así que una migración mergeada llega a producción con el deploy. Contra esa base no se corre nada a mano.

> El plan gratuito apaga el servicio después de 15 minutos sin tráfico, y el primer request después de eso tarda cerca de un minuto. No es un error.

Configuración del servicio, por si hay que recrearlo:

| Campo | Valor |
|---|---|
| Root Directory | Vacío (la raíz del repo, no `apps/api`) |
| Build Command | `npm ci && npm run build -w apps/api && npm exec -w apps/api -- prisma migrate deploy` |
| Start Command | `node apps/api/dist/main.js` |
| Build Filters | `apps/api/**`, `package.json` y `package-lock.json` |
| Health Check Path | `/api/health` |

Variables de entorno:

- `DATABASE_URL`: la cadena directa de `scaps-prod` (sin `-pooler`), con `&connect_timeout=15` al final. Neon suspende la base cuando no se usa, y sin ese margen la API no llega a conectarse al arrancar. `scaps-prod` está en `us-east-1`, la misma región que Render: en otra, cada consulta tarda unos 100 ms más.
- `JWT_SECRET`: propio de producción, distinto del de desarrollo.
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
- `CORS_ORIGIN=https://scaps-web.vercel.app,https://scaps-*-nicolas-yorlano.vercel.app`: la producción de Vercel y todos sus previews. El `*` reemplaza un tramo sin puntos.
- Las seis de almacenamiento: `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY` y `STORAGE_SECRET_KEY` con el token de producción de R2 (`scaps-api-prod`), `STORAGE_BUCKET=scaps-assets`, `STORAGE_PUBLIC_URL` (la base pública del bucket, sin barra al final) y `STORAGE_KEY_PREFIX=prod/`.
- `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`: las del cliente de producción (ver [Ingreso con Google](#ingreso-con-google-google-cloud)).
- `FRONTEND_URL=https://scaps-web.vercel.app`: a dónde lleva el enlace de los correos.
- `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` y `GMAIL_REFRESH_TOKEN`: el permiso para mandar correos (ver [Correos](#correos-gmail)).
- `NODE_VERSION=24.14.1`.

No hay que cargar `NODE_ENV=production`: con esa variable, `npm ci` omite las devDependencies y el build se queda sin Prisma ni Nest CLI. El seed tampoco va en el deploy, porque cada corrida pisa los productos de demo y la clave del admin.

El límite de peticiones reconoce a cada cliente por `CF-Connecting-IP`, la cabecera del Cloudflare que Render tiene delante, y lleva la cuenta en la memoria de la instancia. Si cambia el hosting o se suma otra instancia, hay que revisarlo en `apps/api/src/common/rate-limit.guard.ts`.

### Frontend (Vercel)

La app en producción está en **https://scaps-web.vercel.app**.

Se despliega sola con cada push: `main` va a producción y cualquier otra rama genera un preview, cuyo link Vercel publica en el PR. Los commits que solo tocan `apps/api` no disparan un build. Los previews usan la misma API y la misma base que producción, así que lo que se cree probando un preview (un usuario, por ejemplo) queda en `scaps-prod`.

Configuración del proyecto, por si hay que recrearlo:

| Campo | Valor |
|---|---|
| Root Directory | `apps/web` |
| Framework Preset | Vite |
| Install Command | `cd ../.. && npm ci` (también está en `apps/web/vercel.json`) |
| Deployment Protection | Desactivada, para que cualquiera del equipo pueda abrir los previews |

Variables de entorno. Vite las incrusta al compilar: si cambian, hay que redesplegar.

- `VITE_API_URL=https://scaps-api-770j.onrender.com/api`, para Production y Preview.
- `VITE_GOOGLE_CLIENT_ID`: el ID del cliente de producción (ver [Ingreso con Google](#ingreso-con-google-google-cloud)), solo para Production. En un preview el botón de Google no aparece: Google exige una dirección de vuelta exacta y cada preview tiene la suya.

> El Install Command tiene que instalar desde la raíz. Con el default, Vercel instala solo `apps/web`, sin el TypeScript de la raíz, y el build falla con `tsc: command not found`.

### Ingreso con Google (Google Cloud)

El ingreso con Google usa el proyecto **Scaps** de [Google Cloud](https://console.cloud.google.com), creado con el Gmail de Scaps. Tiene dos clientes, para que el secreto que comparte el equipo no sea el de producción:

| Cliente | Dirección de vuelta autorizada | Dónde va su ID | Dónde va su secreto |
|---|---|---|---|
| `Scaps desarrollo` | `http://localhost:5173/login` | En los dos `.env` de cada integrante | En el `apps/api/.env` de cada integrante |
| `Scaps produccion` | `https://scaps-web.vercel.app/login` | En Render y en Vercel | En Render |

- Google exige que la dirección de vuelta sea exactamente esa. Si cambian el dominio o la ruta, hay que agregar la nueva en el cliente.
- El secreto se ve una sola vez, al crearlo. Si se pierde o se filtra, se genera otro en el mismo cliente y se borra el anterior.
- El proyecto queda en modo **Testing**: para un ingreso que solo pide nombre y email, igual puede entrar cualquier persona.
- En producción, la página de Google dice "Ir a scaps-web.vercel.app" y no "Scaps". Para que muestre el nombre hay que verificar la marca ante Google, con un dominio propio y una política de privacidad publicada.
- Google borra los clientes que pasan seis meses sin uso. Avisa por email 30 días antes.

### Correos (Gmail)

Los correos salen del Gmail de Scaps, por la API de Gmail: el plan gratuito de Render bloquea los puertos de correo (SMTP). El permiso es de un proyecto aparte de Google Cloud, **personal-mode-app**, que solo puede manejar esa cuenta.

- **Si se cambia la contraseña de ese Gmail, los correos dejan de salir.** Hay que sacar otro `GMAIL_REFRESH_TOKEN` y cargarlo en Render.
- La web no avisa si dejan de salir. Se ve en el log de Render: "Los correos no van a salir" al arrancar, o "No se pudo mandar el enlace" con cada pedido.
- Gmail deja mandar 500 correos por día, y cada uno queda en **Enviados** con su enlace.

---

## Estructura

```
Scaps/
├─ apps/
│  ├─ web/    frontend (React + Vite)
│  └─ api/    backend (NestJS)
├─ docs/      documentación del proyecto
└─ package.json
```

El front está ordenado por tema, como la API. Adentro de `apps/web/src`:

```
src/
├─ components/
│  ├─ ui/        piezas sin tema: botones, campos, avisos, diálogos
│  ├─ icons/
│  ├─ layout/    navbar, footer y barra en movimiento
│  ├─ auth/      ingreso y rutas protegidas
│  ├─ product/   fotos y carteles de stock
│  ├─ catalog/
│  ├─ cart/
│  ├─ order/     pantalla del pedido
│  ├─ landing/   la vidriera de la portada
│  ├─ viewer/    visor 3D; scene/ es lo que se dibuja adentro
│  └─ panel/     lo común del panel; list/ (listado) y form/ (alta y edición)
├─ hooks/        por tema
├─ lib/          funciones sin React, por tema
├─ pages/        una por ruta
├─ stores/       estado global (Zustand)
└─ types/        tipos que comparten varios archivos
```

- **Dónde va cada archivo:** primero qué es (componente, hook o función) y después de qué tema. Si lo usan varios temas, va suelto en `hooks/` o `lib/`, o en `ui/` si es un componente.
- **Quién importa a quién:** `pages` → `components` → `hooks` → `lib`, nunca al revés. `ui/` e `icons/` no conocen los otros temas, la tienda no importa del panel y `three` va solo en `viewer/`. Lo revisa `npm run lint`, que además avisa si un archivo pasa las 300 líneas (sin contar los comentarios).
- **Cómo se importa:** `./` dentro de la misma carpeta y `@/` para todo lo demás (`@/` es `apps/web/src`).

---

## Documentación

Toda la documentación del proyecto está en [`docs/`](docs/):

- **[Plan de implementación](docs/Plan_de_Implementacion_Scaps.md)** — alcance del MVP, stack, cronograma y decisiones tomadas
- **[Contrato de la API](docs/contrato-api/Contrato_de_API_Scaps.md)** — endpoints con método, ruta, request y response
- **[Modelo de datos](docs/modelo-de-datos/)** — tablas, campos y diagrama entidad-relación
- **[Guía visual](docs/wireframes/Gu%C3%ADa%20visual%20Scaps%20e-commerce.pdf)** — las doce pantallas del MVP en modo oscuro, con paleta, medidas y grilla. Reemplaza a los wireframes
- **[Modelos 3D](docs/glb/)** — los `.glb` de demo y sus créditos de licencia
- **[Sprints](docs/sprints/)** — backlog de cada sprint; la guía de trabajo del equipo está en el de Sprint 0
- **[Deuda técnica](docs/deuda-tecnica.md)** — lo que se resuelve después del MVP, y por qué

---

## Atribuciones de los modelos 3D

Los modelos usados como productos de demo tienen licencia **CC BY 4.0**, que **obliga a mostrar la atribución de cada autor** allí donde el modelo se use públicamente. En la app están en la página `/creditos`, enlazada desde el footer.

- "Baseball Cap" ([https://skfb.ly/6sEqr](https://skfb.ly/6sEqr)) by Scott VanArsdale is licensed under Creative Commons Attribution ([http://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)).
- "Low Poly Game ready simple cap" ([https://skfb.ly/prEVB](https://skfb.ly/prEVB)) by DanlyVostok is licensed under Creative Commons Attribution ([http://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)).
- "Baseball Cap" ([https://skfb.ly/oEUOq](https://skfb.ly/oEUOq)) by FilipMatlak is licensed under Creative Commons Attribution ([http://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)).
- "Baseball Cap" ([https://skfb.ly/oCGSF](https://skfb.ly/oCGSF)) by FilipMatlak is licensed under Creative Commons Attribution ([http://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)).

El registro de autores, fuentes y licencias está en [`docs/glb/Creditos_Modelos_3D_Scaps.pdf`](docs/glb/Creditos_Modelos_3D_Scaps.pdf). Si se suma un modelo, se actualizan el PDF, la página `/creditos` y esta sección.

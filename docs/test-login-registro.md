# Cómo probar Login, Registro y Recuperar la contraseña

Guía para probar `/login`, `/registro`, `/recuperar` y `/restablecer` desde el navegador, contra tu propia base de Neon.

## 1. Preparar tu entorno

Necesitás **tu propio proyecto de Neon** (cada dev tiene el suyo, ver "Base de datos" en el README).

Crear los archivos `apps/api/.env` y `apps/web/.env`, no vienen en el repo (están en `.gitignore`, cada uno tiene el suyo) la primera vez que cloná la rama:

1. `apps/api/.env`: copiá `apps/api/.env.example` a `apps/api/.env` y completá al menos:
   - `DATABASE_URL`: la cadena de conexión de tu Neon (con "Connection pooling" **apagado** en el panel — las migraciones de Prisma no andan sobre la conexión pooled).
   - `JWT_SECRET`: cualquier string largo y aleatorio (no hace falta que sea memorable, solo que exista).
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: los que quieras para el usuario admin del seed.
   - `GOOGLE_CLIENT_SECRET` y las seis `STORAGE_*`: te las pasan por mensaje privado. Sin ellas la API no arranca (ver "Variables de entorno" en el README).
   - `GMAIL_*`: dejá las tres vacías. Así los correos no salen y aparecen en la consola de la API.
2. `apps/web/.env`: copiá `apps/web/.env.example` a `apps/web/.env` — los valores por defecto ya sirven para local, no hace falta tocarlos. Si tu `.env` es anterior al ingreso con Google, sumale `VITE_GOOGLE_CLIENT_ID`: sin ella, el botón no aparece.
3. Desde la raíz del repo: `npm install`.
4. Crear las tablas y los datos iniciales en tu Neon (desde `apps/api`):
   ```
   npx prisma migrate dev
   npm run seed
   ```

## 2. Levantar los dos servidores

Cada uno en su propia terminal, desde la raíz del repo:

```
npm run start:dev -w @scaps/api
npm run dev -w @scaps/web
```

Confirmá que arrancaron bien:
- Backend: entrar a `http://localhost:3000/api/health` — debería responder algo, no dar error de conexión.
- Frontend: entrar a `http://localhost:5173` — debería cargar la landing.

## 3. Casos a probar

### 3.1 Registro exitoso
1. Ir a `http://localhost:5173/registro`.
2. Completar Nombre, Apellido, Email (uno que no hayas usado antes) y Contraseña (8+ caracteres).
3. Click en "Crear cuenta".
4. **Esperado**: redirige a la landing (`/`) con la sesión ya iniciada: la barra muestra tu nombre (en el celular, al lado del botón del menú).

### 3.2 Cerrar sesión y volver a entrar
1. Con la sesión iniciada del paso 3.1, ir a `http://localhost:5173/login`.
2. **Esperado**: no aparece el formulario; redirige a la landing, porque ya hay sesión. Con `/registro` pasa lo mismo.
3. Click en "Cerrar sesión", en la barra (en el celular, dentro del menú).
4. **Esperado**: la barra vuelve a mostrar "Ingresar" y "Crear cuenta".
5. Ir a `/login`, ingresar el mismo email y contraseña del paso 3.1 y enviar.
6. **Esperado**: redirige a `/` con la sesión iniciada otra vez.

### 3.3 Contraseña incorrecta
1. Ir a `/login`.
2. Ingresar un email registrado con una contraseña equivocada.
3. **Esperado**: mensaje de error visible en el formulario ("Credenciales inválidas" y, debajo, "Si alguna vez entraste con Google, usá ese botón."), sin pantalla rota ni redirección.

### 3.4 Email ya registrado
1. Ir a `/registro`.
2. Completar el formulario con un email que ya se usó en 3.1.
3. **Esperado**: mensaje de error visible ("El email ya está registrado", con la misma ayuda debajo), y el formulario sigue usable (podés corregir el email y reintentar).

### 3.5 Validación de cliente (sin llegar a pedir nada al backend)
1. En `/registro` o `/login`, intentar enviar el formulario con campos vacíos.
2. **Esperado**: cada campo vacío queda en rojo con su mensaje debajo ("Ingresá tu email") y el foco va al primero. No aparece el globo del navegador.
3. En `/registro`, poner una contraseña de menos de 8 caracteres y enviar.
4. **Esperado**: el mensaje aparece debajo del campo y se va solo al llegar a 8 caracteres, sin llegar a golpear el backend.

### 3.6 Doble envío
1. En cualquiera de las dos pantallas, completar el formulario y hacer click en el botón de submit.
2. **Esperado**: mientras el request está en curso, el botón muestra "Ingresando…" o "Creando cuenta…" con un indicador de carga, y un segundo click o un Enter no mandan otro request.

### 3.7 Volver a la pantalla pedida
1. Sin sesión, agregar una gorra desde el catálogo, abrir el carrito y tocar "Finalizar compra".
2. **Esperado**: redirige a `/login`, que avisa que el carrito queda guardado.
3. Ingresar con una cuenta válida (o crear una desde "Crear cuenta", o continuar con Google).
4. **Esperado**: va a `/pedido` con la gorra agregada, no a la landing, y el botón Atrás no regresa al formulario.

### 3.8 Sin conexión con el backend
1. Cortar el backend (Ctrl+C en su terminal) y, en `/login` o `/registro`, enviar el formulario completo.
2. **Esperado**: arriba del botón aparece un aviso gris ("No pudimos conectar con el servidor. Revisá tu conexión y volvé a intentar.") y ningún campo queda en rojo.
3. Levantar el backend de nuevo y reenviar.
4. **Esperado**: el aviso desaparece y el envío sigue su curso normal.

### 3.9 Continuar con Google
El front tiene que estar en `http://localhost:5173`: es la única dirección que Google acepta en desarrollo.
1. Sin sesión, ir a `/login` (o a `/registro`) y tocar "Continuar con Google".
2. **Esperado**: se abre la página de Google, en la misma pestaña, para elegir la cuenta.
3. Elegir una cuenta que no hayas usado antes en Scaps.
4. **Esperado**: vuelve a `/login`, que muestra "Ingresando con Google…" en lugar del formulario, y redirige a la landing con la sesión iniciada.
5. Cerrar sesión y repetir con la misma cuenta.
6. **Esperado**: Google vuelve a preguntar con qué cuenta seguir, y se entra al mismo usuario.

### 3.10 Google con un email que ya tiene contraseña
1. Crear una cuenta desde `/registro` con tu Gmail, agregar una gorra al carrito y cerrar sesión.
2. Tocar "Continuar con Google" y elegir ese Gmail.
3. **Esperado**: entra a la misma cuenta, con la gorra en el carrito.
4. Cerrar sesión e ingresar con ese email y la contraseña del paso 1.
5. **Esperado**: "Credenciales inválidas", porque al entrar con Google la contraseña se anula.

El admin entra solo con contraseña: si su email es de Google, al volver se lee "Ya tenés una cuenta con ese email. Ingresá con tu contraseña."

### 3.11 Arrepentirse en la página de Google
1. Tocar "Continuar con Google" y volver con el botón Atrás del navegador.
2. **Esperado**: aparece `/login` sin ningún error, y el botón se puede tocar de nuevo.
3. Con una cuenta que nunca entró a Scaps, tocar "Cancelar" cuando Google pide permiso.
4. **Esperado**: lo mismo, sin ningún error.

### 3.12 Muchos intentos seguidos
1. En `/login`, intentar ingresar 11 veces en menos de un minuto con una contraseña equivocada.
2. **Esperado**: las primeras 10 dicen "Credenciales inválidas"; la última, "Demasiados intentos seguidos. Esperá un minuto y volvé a intentar".
3. Esperar un minuto e ingresar con la contraseña correcta.
4. **Esperado**: entra normalmente.

### 3.13 Recuperar la contraseña
1. Con una cuenta creada en `/registro` y la sesión cerrada, ir a `/login`, escribir su email y tocar "¿Olvidaste tu contraseña?".
2. **Esperado**: abre `/recuperar` con el email ya escrito.
3. Tocar "Enviar enlace".
4. **Esperado**: aparece "Revisá tu email" y, en la consola de la API, el correo con su enlace.
5. Abrir el enlace en otra pestaña, elegir una contraseña nueva y guardarla.
6. **Esperado**: pasa a `/login`, que dice "Listo, ya cambiaste tu contraseña. Ingresá con la nueva."
7. Ingresar con la nueva.
8. **Esperado**: entra, y la primera pestaña también. La contraseña vieja ya no sirve.

### 3.14 Un enlace que ya no sirve
1. Abrir otra vez el enlace de 3.13, escribir una contraseña y guardarla.
2. **Esperado**: "Este enlace ya no sirve", con un botón para pedir otro. Pasa lo mismo a los 30 minutos y con un enlace al que le siguió otro más nuevo.

### 3.15 Cuándo no sale el correo
1. En `/recuperar`, pedir el enlace para un email sin cuenta.
2. **Esperado**: la misma pantalla "Revisá tu email", y nada en la consola. Así nadie averigua qué emails tienen cuenta. Con el email del admin pasa lo mismo: su contraseña se cambia con el seed.
3. Pedirlo dos veces seguidas para una cuenta que existe, con "Probar con otro email".
4. **Esperado**: un solo correo en la consola. El siguiente sale recién a los 5 minutos.

### 3.16 Una cuenta de Google
1. Con una cuenta creada con "Continuar con Google", pedir el enlace y elegir una contraseña.
2. **Esperado**: entra con esa contraseña, y "Continuar con Google" sigue llevando a la misma cuenta.

### 3.17 Las sesiones abiertas se cierran
1. Ingresar con la misma cuenta en una ventana de incógnito y, desde la ventana normal, cambiar la contraseña con el enlace.
2. En la de incógnito, recargar la página y abrir el carrito.
3. **Esperado**: la sesión se cerró: aparece `/login`, que dice "Tu sesión venció. Ingresá de nuevo para seguir."

### 3.18 Recuperar la contraseña desde Finalizar compra
1. Sin sesión, agregar una gorra, tocar "Finalizar compra" en el carrito y, en `/login`, "¿Olvidaste tu contraseña?".
2. Pedir el enlace, abrirlo en otra pestaña, cambiar la contraseña e ingresar ahí.
3. **Esperado**: la primera pestaña sigue sola a `/pedido`, con la gorra.

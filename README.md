# Plataforma de Eventos e Inscripciones

API REST para la gestión de eventos y sus inscripciones. La primera
pre-entrega estableció la base arquitectónica (Express, configuración por
variables de entorno y separación por capas). La segunda sumó el registro
seguro de usuarios (validación, email normalizado, bcrypt, MongoDB) y el
modelado de eventos con persistencia real detrás del DAO. La tercera completó
la autenticación: login con bcrypt, JWT firmado con una clave secreta, cookie
`HttpOnly`, ruta protegida `/current` y logout. Esta cuarta pre-entrega
refactoriza esa autenticación con **Passport.js**: las estrategias `register`,
`login` y `current` viven centralizadas en `src/config/passport.config.js`, sin
cambiar el contrato externo de la API.

## Temática

Plataforma de eventos e inscripciones: difusión de eventos, gestión de cupos y
registro de participantes. Las próximas entregas incorporan roles, autorización
por recurso, inscripciones y estrategias externas de Passport.

## Tecnologías

- Node.js 20.19+ (ESM, `import`/`export`)
- Express 4
- MongoDB + Mongoose
- bcryptjs (hash y comparación de contraseñas)
- Passport.js (estrategias de autenticación)
- jsonwebtoken (firma y verificación de JWT)
- cookie-parser (lectura de la cookie de sesión)
- dotenv
- `node:test` + Supertest (los tests usan `mongodb-memory-server`)

## Requisitos

- Node.js 20.19 o superior
- npm
- MongoDB local o una cadena de conexión (por ejemplo, MongoDB Atlas)

## Instalación

```bash
git clone https://github.com/joaquin90jnp-blip/plataforma-eventos-m4.git
cd plataforma-eventos-m4
npm install
```

## Variables de entorno

Copiar el archivo de ejemplo y ajustar los valores:

```bash
cp .env.example .env
```

| Variable     | Obligatoria | Valor por defecto | Descripción                                             |
|--------------|-------------|-------------------|---------------------------------------------------------|
| `PORT`       | No          | `3000`            | Puerto del servidor (entero entre 1 y 65535)             |
| `NODE_ENV`   | No          | `development`     | Entorno de ejecución                                    |
| `MONGO_URL`  | Sí          | vacío             | Cadena de conexión a MongoDB                             |
| `JWT_SECRET` | Sí (salvo test) | vacío         | Clave secreta usada para firmar y verificar los JWT      |
| `JWT_EXPIRES_IN` | No      | `1h`              | Expiración del JWT (formato de `jsonwebtoken`: `1h`, `2d`, `3600`) |

`JWT_SECRET` debe ser una cadena larga y aleatoria; nunca se escribe en el
código. El servidor no firma tokens si falta. En `NODE_ENV=test` se usa una
clave efímera para poder correr la suite sin `.env`.

El archivo `.env` está excluido de Git. Nunca subir credenciales al repositorio.

## Ejecución

```bash
npm start        # producción
npm run dev      # desarrollo con recarga automática
PORT=4000 npm start
```

El servidor valida `MONGO_URL` y se conecta a MongoDB antes de escuchar. Si la
variable falta o la conexión falla, el proceso termina con un mensaje claro.

## Tests

```bash
npm test
```

Cubre salud y eventos (GET desde MongoDB), validación del puerto y de la
conexión, JSON inválido, registro, login, JWT, cookie, ruta protegida y logout.
Incluye 73 tests: registro y normalización de email, duplicados y rol forzado,
contraseña hasheada, login correcto e incorrecto, mensaje genérico de
credenciales, cookie `HttpOnly`/`SameSite=Lax`/`Max-Age`, `/current` con y sin
cookie, token manipulado y expirado, logout, registro de las estrategias de
Passport, paginación de eventos y validaciones de ambos modelos. Los tests
levantan un MongoDB efímero con `mongodb-memory-server`; no requieren una base
local.

El workflow `.github/workflows/tests.yml` corre la suite en cada push y pull
request.

## Estructura de carpetas

```
proyecto-eventos/
├── src/
│   ├── app.js                      # Express, cookie-parser y passport.initialize()
│   ├── server.js                   # conecta MongoDB, levanta el servidor y maneja cierre
│   ├── config/
│   │   ├── env.js                  # carga dotenv y valida variables
│   │   ├── db.js                   # conexión/desconexión con Mongoose
│   │   └── passport.config.js      # estrategias register, login y current
│   ├── routes/
│   │   ├── health.router.js
│   │   ├── events.router.js
│   │   └── sessions.router.js      # delega en Passport y logout directo
│   ├── controllers/
│   │   ├── health.controller.js
│   │   ├── events.controller.js
│   │   └── sessions.controller.js  # genera el JWT y setea/borra la cookie
│   ├── services/
│   │   ├── events.service.js
│   │   └── sessions.service.js     # helper de error duplicado de MongoDB
│   ├── repositories/
│   │   ├── events.repository.js
│   │   └── users.repository.js
│   ├── dao/
│   │   ├── events.dao.js           # consultas Mongoose con paginación
│   │   └── users.dao.js            # consultas Mongoose (incluye password para login)
│   ├── models/
│   │   ├── User.js                 # esquema, roles y serialización pública
│   │   └── Event.js                # esquema, estados y serialización pública
│   ├── middlewares/
│   │   ├── notFound.js
│   │   ├── methodNotAllowed.js
│   │   ├── auth.middleware.js      # alias de la estrategia current
│   │   └── errorHandler.js
│   └── utils/
│       ├── asyncHandler.js
│       ├── hash.js                 # bcrypt: hash y comparación
│       ├── jwt.js                  # firmar/verificar JWT
│       ├── httpError.js            # errores con status y mensaje público
│       └── validation.js           # email, normalización y mínimos
├── test/
│   ├── app.test.js
│   ├── db.test.js
│   ├── env.test.js
│   ├── errorHandler.test.js
│   ├── events.test.js
│   ├── hash.test.js
│   ├── health.test.js
│   ├── jwt.test.js
│   ├── passport.test.js
│   ├── register.test.js
│   ├── session-auth.test.js
│   └── validation.test.js
├── test-utils/
│   └── mongo.js                    # MongoDB efímero para tests
├── .github/workflows/tests.yml     # CI de la suite
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Flujo de una petición: `routes` → `Passport` (estrategia) → `controllers` →
`repositories` → `dao` → `models`. La ruta solo enruta y delega la
autenticación; la estrategia valida y deja el usuario en `req.user`; el
controller traduce HTTP; repository y dao acceden a los datos.

## Autenticación con Passport

Passport se inicializa una sola vez en `app.js` con `passport.initialize()`.
Las estrategias están centralizadas en `src/config/passport.config.js`; ninguna
vive en `app.js` ni en las rutas.

| Estrategia | Ruta | Qué hace | Quién responde |
|------------|------|----------|----------------|
| `register` | `POST /api/sessions/register` | Valida campos, normaliza email, aplica bcrypt, controla duplicados y fuerza rol `user` | Controller: `201` con usuario público |
| `login` | `POST /api/sessions/login` | Busca al usuario, compara contraseña con bcrypt y devuelve el usuario público | Controller: firma el JWT y setea la cookie |
| `current` | `GET /api/sessions/current` | Lee la cookie `currentUser`, verifica el JWT y deja `{ id, email, role }` en `req.user` | Controller: `200` con el payload |

Puntos clave de la organización:

- La estrategia **no** genera el JWT. Tras `passport.authenticate('login', ...)`,
  el controller de login llama a `signToken` y setea la cookie `currentUser`.
- Los errores de validación y de credenciales viajan como `error` de Passport
  con `httpError`; el `errorHandler` existente conserva el JSON y los códigos
  400/401/409 de la API.
- `logout` no pasa por Passport: solo elimina la cookie.
- `src/middlewares/auth.middleware.js` es un alias de la estrategia `current`
  para proteger otras rutas sin duplicar validación.
- El archivo queda preparado para providers externos: para sumar Google, GitHub,
  etc. se agrega otra estrategia y su `passport.use(...)` en
  `passport.config.js`, sin tocar `app.js` ni las rutas existentes.

## Modelo User

| Campo        | Tipo    | Detalle                                              |
|--------------|---------|------------------------------------------------------|
| `first_name` | String  | Obligatorio, se guarda con `trim`                    |
| `last_name`  | String  | Obligatorio, se guarda con `trim`                    |
| `email`      | String  | Obligatorio, único, normalizado (`trim` + minúsculas) |
| `password`   | String  | Obligatorio, solo se guarda el hash bcrypt           |
| `role`       | String  | `user` \| `organizer` \| `admin`; por defecto `user`  |

El campo `password` tiene `select: false` y el modelo elimina la contraseña en
`toJSON`. La respuesta HTTP se construye con `toPublicUser`, que solo expone
`id`, `first_name`, `last_name`, `email` y `role`.

## Modelo Event

| Campo         | Tipo     | Detalle                                                        |
|---------------|----------|----------------------------------------------------------------|
| `title`       | String   | Obligatorio, `trim`, entre 3 y 120 caracteres                  |
| `description` | String   | Opcional, `trim`, máximo 2000 caracteres (default `""`)        |
| `date`        | Date     | Obligatorio                                                    |
| `capacity`    | Number   | Obligatorio, entero mayor o igual a 1 (cupo total)             |
| `location`    | String   | Opcional, `trim`, máximo 200 caracteres (default `""`)         |
| `status`      | String   | `draft` \| `published` \| `cancelled`; por defecto `draft`     |
| `organizer`   | ObjectId | Referencia opcional a `User` (quién organiza)                  |

Los eventos se listan ordenados por `date` ascendente, con un índice
`{ date: 1 }` que evita ordenar en memoria. El listado pagina con `limit`
(1-100, por defecto 20) y `offset` (por defecto 0). La respuesta usa
`toPublicEvent`, que expone `id`, `title`, `description`, `date` (ISO 8601),
`capacity`, `location`, `status` y `organizer` (id o `null`).

### Decisiones de modelado

- **Inscripciones como colección aparte**: no se guardan embebidas en `Event`.
  Un evento puede tener muchas inscripciones y la lista crecería sin límite
  (límite de 16 MB por documento). La próxima entrega usará una colección
  `inscriptions` con referencia a `Event` y `User`, e índice único
  `(event, user)` para evitar duplicados.
- **Cupos**: `capacity` es el total del evento. La cantidad de inscriptos se
  calculará contando inscripciones, no duplicando un contador que pueda quedar
  desincronizado. Si más adelante se necesita rendimiento, se puede agregar un
  contador denormalizado con validación transaccional.
- **Organizador por referencia**: `organizer` apunta a `User` en lugar de
  copiar nombre/email; evita datos duplicados y permite usar el rol
  `organizer` en la autorización.
- **Estado del evento**: `draft` (borrador), `published` (visible) y
  `cancelled` (cancelado). El listado público por ahora devuelve todos los
  estados; la próxima entrega definirá el filtro según el rol que consulta.

## Conexión a MongoDB

La conexión se abre una sola vez al arrancar el servidor y queda encapsulada
detrás del DAO; ni las rutas ni los controllers conocen Mongoose.

```
server.js
   │  connectDB(env.MONGO_URL)
   ▼
Mongoose ──────────────► MongoDB
   ▲
   │  find / create / findOne
dao/users.dao.js · dao/events.dao.js
   ▲
repositories/*.repository.js
   ▲
services/*.service.js
   ▲
controllers/*.controller.js
   ▲
routes/*.router.js
```

- `config/db.js` valida que `MONGO_URL` exista, conecta con
  `serverSelectionTimeoutMS: 5000` (falla rápido si Mongo no responde) y expone
  `connectDB` / `disconnectDB`.
- `server.js` desconecta Mongoose durante el cierre ordenado (`SIGINT` /
  `SIGTERM`), con un límite de 10 segundos.
- `app.js` no abre conexiones: se puede importar en tests sin base real.
- Los tests usan `mongodb-memory-server` en `test-utils/mongo.js`.
- Cambiar de motor implica reescribir solo el DAO y el modelo.

## Rutas disponibles

| Método | Ruta                       | Descripción                        | Respuesta                                        |
|--------|----------------------------|------------------------------------|--------------------------------------------------|
| GET    | `/api/health`              | Estado del servidor                | `200 {"status":"ok","message":"Servidor activo"}` |
| GET    | `/api/health/ready`        | Readiness: conexión a MongoDB      | `200` conectada / `503` sin base                 |
| GET    | `/api/events`              | Eventos persistidos, por fecha     | `200 {"status":"success","payload":[...]}`        |
| GET    | `/api/sessions`            | Estructura inicial, sin auth       | `200 {"status":"success","payload":[]}`           |
| POST   | `/api/sessions/register`   | Registro público de usuario        | `201` con el usuario público                     |
| POST   | `/api/sessions/login`      | Login y cookie `currentUser`       | `200` + cookie `HttpOnly`                        |
| GET    | `/api/sessions/current`    | Usuario autenticado (protegida)    | `200` con `{ id, email, role }` / `401`          |
| POST   | `/api/sessions/logout`     | Cierra sesión y borra la cookie    | `200 {"status":"success","message":"Sesión cerrada"}` |

## POST /api/sessions/login

Valida `email` y `password`, busca al usuario y compara la contraseña con el
hash almacenado mediante bcrypt. Si las credenciales son correctas, firma un
JWT con `{ id, email, role }` y lo guarda en la cookie `currentUser`.

La cookie se envía con `httpOnly: true`, `sameSite: "lax"`, `maxAge: 3600000`
(1 hora) y `secure: true` solo cuando `NODE_ENV=production`.

### Request

```json
{
  "email": "ana@mail.com",
  "password": "Secreta123"
}
```

### Response 200

Incluye el header `Set-Cookie: currentUser=<jwt>; Max-Age=3600; Path=/; HttpOnly; SameSite=Lax`.

```json
{
  "status": "success",
  "message": "Login correcto"
}
```

### Errores

| Situación                                   | Status | Body                                                        |
|---------------------------------------------|--------|-------------------------------------------------------------|
| Falta email o contraseña                    | 400    | `{"status":"error","message":"Email y contraseña son obligatorios"}` |
| Email inexistente o contraseña incorrecta   | 401    | `{"status":"error","message":"Credenciales inválidas"}`     |
| Método no permitido                         | 405    | `{"status":"error","message":"Método GET no permitido en /api/sessions/login"}` |

El mensaje `Credenciales inválidas` es siempre el mismo: no revela si falló el
email o la contraseña.

## GET /api/sessions/current

Ruta protegida por la estrategia `current` de Passport (expuesta como
`middlewares/auth.middleware.js`). La estrategia lee la cookie `currentUser`,
verifica el JWT y guarda su payload público en `req.user`.

### Request

```bash
curl http://localhost:3000/api/sessions/current -b "currentUser=<jwt>"
```

### Response 200

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a...",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

### Response 401

Se devuelve tanto si no hay cookie como si el token es inválido, fue
manipulado o expiró.

```json
{
  "status": "error",
  "message": "No autenticado"
}
```

## POST /api/sessions/logout

Elimina la cookie `currentUser` y confirma la operación. No requiere body.

### Response 200

Incluye `Set-Cookie: currentUser=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; HttpOnly; SameSite=Lax`.

```json
{
  "status": "success",
  "message": "Sesión cerrada"
}
```

## POST /api/sessions/register

### Campos esperados

| Campo        | Tipo   | Obligatorio | Validación                                  |
|--------------|--------|-------------|---------------------------------------------|
| `first_name` | string | Sí          | No puede estar vacío                        |
| `last_name`  | string | Sí          | No puede estar vacío                        |
| `email`      | string | Sí          | Formato de email; se normaliza antes de guardar |
| `password`   | string | Sí          | Entre 8 y 72 bytes                          |

`role` se ignora aunque venga en el body: el registro público siempre crea
usuarios con rol `user`.

### Request

```json
{
  "first_name": "Ana",
  "last_name": "Pérez",
  "email": "Ana@Mail.com ",
  "password": "Secreta123"
}
```

### Response 201

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a...",
    "first_name": "Ana",
    "last_name": "Pérez",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

La respuesta nunca incluye `password`, ni en texto plano ni hasheada.

### Errores

| Situación                          | Status | Body                                                    |
|------------------------------------|--------|---------------------------------------------------------|
| Campos faltantes o vacíos          | 400    | `{"status":"error","message":"Faltan campos obligatorios"}` |
| Email con formato inválido         | 400    | `{"status":"error","message":"Email inválido"}`          |
| Contraseña de menos de 8 caracteres| 400    | `{"status":"error","message":"La contraseña debe tener al menos 8 caracteres"}` |
| Contraseña de más de 72 bytes      | 400    | `{"status":"error","message":"La contraseña no puede superar los 72 bytes"}` |
| Paginación inválida                | 400    | `{"status":"error","message":"Parámetros de paginación inválidos"}` |
| Email ya registrado                | 409    | `{"status":"error","message":"El email ya está registrado"}` |
| Método no permitido                | 405    | `{"status":"error","message":"Método GET no permitido en /api/sessions/register"}` |
| JSON inválido                      | 400    | `{"status":"error","message":"JSON inválido"}`           |

### Probar con curl

Con el servidor y MongoDB activos:

```bash
# Listar eventos persistidos (vacío si la base no tiene eventos)
curl http://localhost:3000/api/events

# Paginar: primeros 10 y luego los siguientes 10
curl "http://localhost:3000/api/events?limit=10&offset=0"
curl "http://localhost:3000/api/events?limit=10&offset=10"

# Readiness: confirma que MongoDB está conectada
curl http://localhost:3000/api/health/ready

# Registro exitoso
curl -i -X POST http://localhost:3000/api/sessions/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Ana","last_name":"Pérez","email":"Ana@Mail.com ","password":"Secreta123"}'

# Email duplicado (responde 409)
curl -i -X POST http://localhost:3000/api/sessions/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Ana","last_name":"Pérez","email":"ANA@mail.com","password":"Secreta123"}'

# Campos faltantes (responde 400)
curl -i -X POST http://localhost:3000/api/sessions/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Ana"}'

# Login: -c guarda la cookie currentUser en cookies.txt
curl -i -c cookies.txt -X POST http://localhost:3000/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@mail.com","password":"Secreta123"}'

# Usuario autenticado: -b envía la cookie guardada (responde 200)
curl -i -b cookies.txt http://localhost:3000/api/sessions/current

# /current sin cookie (responde 401)
curl -i http://localhost:3000/api/sessions/current

# Logout: borra la cookie
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:3000/api/sessions/logout

# Login con contraseña incorrecta (responde 401 genérico)
curl -i -X POST http://localhost:3000/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@mail.com","password":"Incorrecta123"}'
```

### Verificar que la contraseña está hasheada en MongoDB

Con `mongosh`:

```js
use eventos
db.users.findOne(
  { email: "ana@mail.com" },
  { first_name: 1, last_name: 1, email: 1, role: 1, password: 1 }
)
```

El documento muestra un valor como
`password: "$2b$10$..."`, nunca `"Secreta123"`.

## Seguridad aplicada

- La contraseña se hashea con bcrypt (10 rondas) en `utils/hash.js` antes de
  llegar al dao; la base solo guarda el hash.
- El hash se genera dentro de la estrategia `register`, no en la ruta ni en el
  modelo.
- La validación de registro y login está centralizada en las estrategias de
  Passport (`config/passport.config.js`); las rutas solo delegan.
- `password` tiene `select: false` y se elimina en `toJSON` y `toObject`; la
  respuesta usa un presenter explícito.
- Se rechazan contraseñas de más de 72 bytes para evitar el truncamiento
  silencioso de bcrypt.
- El rol del registro público es fijo (`user`); no se acepta desde el body.
- El email se normaliza y el índice único evita duplicados incluso ante dos
  peticiones simultáneas (se traduce el error `E11000` a 409).
- La comparación de contraseñas usa `verifyPassword` (bcrypt) y nunca compara
  texto plano.
- El login responde siempre `Credenciales inválidas` ante cualquier fallo, para
  no filtrar si existe una cuenta con ese email.
- El JWT se firma en `utils/jwt.js` con `JWT_SECRET` desde el entorno y caduca
  según `JWT_EXPIRES_IN`. El payload solo contiene `id`, `email` y `role`.
- La cookie es `HttpOnly` (no accesible desde JavaScript), `SameSite=Lax`
  (mitiga CSRF en navegaciones cruzadas) y `Secure` en producción.
- La estrategia `current` no consulta la base: valida la firma y la
  expiración del token antes de exponer `req.user`.
- Logout invalida la sesión del navegador borrando la cookie `currentUser`.
- `.env`, `node_modules` y logs están excluidos por `.gitignore`.

## Próximas entregas

Roles y autorización por recurso, CRUD de eventos, inscripciones, control de
cupos, notificaciones y estrategias externas de Passport (Google, GitHub).

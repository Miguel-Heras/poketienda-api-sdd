# PokéTienda API

API REST para gestionar el inventario de una tienda de productos Pokémon: usuarios, categorías y productos. Al dar de alta un producto, completa sus datos (número de Pokédex, tipo e imagen) con [PokéAPI](https://pokeapi.co).

Hecha con Node.js, Express y MongoDB (Mongoose).

## Requisitos

- Node.js 20.19 o superior
- MongoDB en local o una cuenta de MongoDB Atlas
- Conexión a internet para crear productos (consulta PokéAPI)

## Instalación

```bash
git clone https://github.com/Miguel-Heras/poketienda-api-sdd.git
cd poketienda-api-sdd
npm install
cp .env.example .env
```

Genera un secreto y ponlo en `JWT_SECRET`, dentro del archivo `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Arranca la API:

```bash
npm run dev    # desarrollo, se reinicia al guardar cambios
npm start      # ejecución normal
```

Para comprobar que funciona, abre http://localhost:8080/api/health.

> Desde el emulador de Android, usa `http://10.0.2.2:8080` en lugar de `localhost`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `MONGO_URI` | Sí | Conexión a MongoDB, local o Atlas |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens, de al menos 32 caracteres |
| `POKEAPI_BASE_URL` | Sí | `https://pokeapi.co/api/v2/pokemon` |
| `PORT` | No | Puerto de la API (por defecto, 8080) |
| `TRUST_PROXY` | Solo en la nube | Cuántos proxies hay delante de la API; en Railway, `2`. Con un valor menor al real o sin ella, el límite de intentos de login se comparte entre varios usuarios. En local no se define |

Sin `MONGO_URI` o `JWT_SECRET`, la API no arranca e indica el motivo en la consola.

## Usuarios y permisos

Toda cuenta nueva se crea como `VENDEDOR`.

| Acción | Sin sesión | `VENDEDOR` | `ADMIN` |
|---|:---:|:---:|:---:|
| Consultar categorías y productos | ✅ | ✅ | ✅ |
| Crear categorías | ❌ | ✅ | ✅ |
| Editar y eliminar categorías | ❌ | ❌ | ✅ |
| Crear y editar productos | ❌ | ✅ | ✅ |
| Eliminar productos | ❌ | ❌ | ✅ |

### Crear el primer ADMIN

Registra una cuenta y cambia su rol en la base de datos con `mongosh`:

```js
use poketienda_db
db.usuarios.updateOne({ email: "tu@correo.com" }, { $set: { rol: "ADMIN" } })
```

El cambio se aplica de inmediato, sin volver a iniciar sesión.

## Rutas

Todas empiezan por `/api`. Las que requieren sesión necesitan esta cabecera:

```
Authorization: Bearer <token>
```

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/health` | Público |
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público |
| GET | `/categorias/obtenerVarios` | Público |
| GET | `/categorias/obtenerUno/:id` | Público |
| POST | `/categorias/alta` | Con sesión |
| PUT | `/categorias/actualizar/:id` | `ADMIN` |
| DELETE | `/categorias/eliminar/:id` | `ADMIN` |
| GET | `/productos/obtenerVarios` | Público |
| GET | `/productos/obtenerUno/:id` | Público |
| POST | `/productos/alta` | Con sesión |
| PUT | `/productos/actualizar/:id` | Con sesión |
| DELETE | `/productos/eliminar/:id` | `ADMIN` |

El listado de categorías solo incluye las activas. Al actualizar, basta con enviar los campos que cambian.

### Registro

`POST /api/auth/register`

```json
{
  "nombre": "Ana",
  "email": "ana@example.com",
  "password": "Clave123"
}
```

La contraseña debe tener al menos 8 caracteres.

### Inicio de sesión

`POST /api/auth/login`

```json
{
  "email": "ana@example.com",
  "password": "Clave123"
}
```

Respuesta:

```json
{
  "exito": true,
  "mensaje": "Inicio de sesión exitoso",
  "usuario": {
    "id": "665f1c2e8a4b3d0012345678",
    "nombre": "Ana",
    "email": "ana@example.com",
    "rol": "VENDEDOR"
  },
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

El token dura 1 hora y no se renueva: al caducar hay que iniciar sesión de nuevo.

### Crear una categoría

`POST /api/categorias/alta`

```json
{
  "nombre": "Peluches",
  "descripcion": "Peluches oficiales",
  "codigoPasillo": "A1"
}
```

El nombre no se puede repetir, sin distinguir mayúsculas de minúsculas. El campo opcional `activo` vale `true` por defecto.

### Crear un producto

`POST /api/productos/alta`

```json
{
  "nombre": "Peluche de Pikachu",
  "descripcion": "Peluche oficial de 30 cm",
  "pokemonEspecie": "pikachu",
  "categoriaId": "665f1d908a4b3d0012345679",
  "ubicacion": "Estante 3",
  "precio": 299.9,
  "stock": 15
}
```

Respuesta:

```json
{
  "exito": true,
  "mensaje": "Producto creado correctamente",
  "producto": {
    "_id": "665f1e3a8a4b3d001234567a",
    "nombre": "Peluche de Pikachu",
    "descripcion": "Peluche oficial de 30 cm",
    "pokemonEspecie": "pikachu",
    "categoriaId": {
      "_id": "665f1d908a4b3d0012345679",
      "nombre": "Peluches",
      "codigoPasillo": "A1"
    },
    "ubicacion": "Estante 3",
    "precio": 299.9,
    "stock": 15,
    "datosExternos": {
      "pokedexId": 25,
      "tipoPrincipal": "electric",
      "spriteOficial": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png"
    },
    "fechaCreacion": "2026-12-22T18:30:00.000Z",
    "__v": 0
  }
}
```

- `descripcion`: opcional. Si nunca se envió, no aparece en la respuesta.
- `pokemonEspecie`: nombre usado en PokéAPI, solo con letras sin acento, números y guiones (por ejemplo, `mr-mime`).
- `categoriaId`: debe ser una categoría existente y activa.
- `precio`: mínimo 0.01.
- `stock`: número entero, 0 o más.

## Errores

Todos los errores tienen el mismo formato:

```json
{
  "exito": false,
  "mensaje": "Descripción del error"
}
```

| Código | Significado |
|---|---|
| 400 | Datos no válidos o repetidos |
| 401 | Credenciales incorrectas, o sesión ausente, caducada o no válida |
| 403 | La cuenta no tiene permiso |
| 404 | El recurso o la ruta no existe |
| 409 | La categoría tiene productos y no se puede eliminar |
| 429 | 10 contraseñas incorrectas en 15 minutos desde la misma IP |
| 500 | Error interno; el detalle queda en la consola del servidor |
| 503 | PokéAPI no está disponible |

## Pruebas

```bash
npm test
```

Necesitan MongoDB en marcha en `mongodb://127.0.0.1:27017`. Cada grupo crea su propia base temporal (`poketienda_test_...`) y la borra al terminar: nunca usan la base de `MONGO_URI`. PokéAPI se simula, así que no hace falta internet.

Para usar otro servidor de MongoDB, define `TEST_MONGO_URI` con su dirección, sin nombre de base de datos.

## Estructura

```
app.js          Configuración de Express y arranque
config/         Conexión a MongoDB
routes/         Rutas y permisos de cada una
controllers/    Reciben la petición y envían la respuesta
services/       Lógica de negocio y consulta a PokéAPI
models/         Esquemas de Mongoose
middlewares/    Tokens, roles, límite de login y errores
utils/          Funciones compartidas
tests/          Pruebas automáticas
```

## Flujo de trabajo

`develop-miguel` → pull request → `develop` → pull request → `main`

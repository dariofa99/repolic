# Repositorio de Creaciones - Frontend

Aplicación web del **Repositorio Institucional de Creaciones de la Universidad de Nariño (UDENAR)**. Permite a estudiantes e investigadores registrar y gestionar productos académicos, y a administradores gestionar el catálogo institucional.

Este proyecto es el cliente Angular del backend Laravel [`repositoriolic`](../repositoriolic/README.md). La API del backend es la fuente de datos y aplica la autenticación, los roles y los permisos.

## Funcionalidades

- Inicio de sesión, registro público y gestión del perfil.
- Portal para que estudiantes/investigadores creen y actualicen sus productos, administren autores y adjunten o descarguen archivos.
- Panel administrativo para gestionar productos, referencias, grupos de investigación, fuentes de financiación y usuarios.
- Rutas protegidas según el usuario autenticado y su rol.

## Tecnologías

- Angular 20 y TypeScript 5.8.
- Angular Material y Angular CDK.
- RxJS 7.8.
- Jasmine y Karma para pruebas.
- Node.js compatible con Angular 20 (20.19+, 22.12+ o 24+) y npm.

## Estructura

```text
src/
├── app/
│   ├── core/        # Autenticación, repositorios, servicios, facades y resolvers
│   ├── features/    # Páginas de autenticación, administración y portal estudiantil
│   ├── shared/      # Elementos reutilizables
│   ├── app.routes.ts
│   └── app.config.ts
├── environments/    # URL del backend para desarrollo y producción
└── styles.css
```

## Requisitos

- Node.js compatible con Angular 20 y npm.
- El backend `repositoriolic` en ejecución y accesible desde el navegador.

## Instalación y ejecución local

1. Clona ambos repositorios en directorios separados. En los siguientes comandos se supone que `frontend` y `repositoriolic` están dentro de una misma carpeta:

   ```powershell
   cd frontend
   npm ci
   ```

2. Configura la dirección base del backend en `src/environments/environment.development.ts`. El frontend agrega `/api` automáticamente:

   ```typescript
   export const environment = {
     production: false,
     backendUrl: 'http://repositorios.informatica.local'
   } as const;
   ```

   Si ejecutas Laravel con `php artisan serve`, normalmente puedes usar `http://127.0.0.1:8000` como `backendUrl`. Asegúrate de que el backend permita en CORS el origen del frontend (por defecto, `http://localhost:4200`).

3. En otra terminal, configura e inicia el backend siguiendo las instrucciones de [`repositoriolic/README.md`](../repositoriolic/README.md). Para el entorno local, sus pasos principales son:

   ```powershell
   cd ..\repositoriolic
   composer install
   Copy-Item .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```

4. Desde el directorio `frontend`, inicia Angular:

   ```powershell
   npm start
   ```

   Abre `http://localhost:4200`.

## Integración con la API

La URL de la API se forma como `{backendUrl}/api`. El frontend consume, entre otros, estos endpoints:

| Funcionalidad | Endpoints del backend |
| --- | --- |
| Registro e inicio de sesión | `POST /api/auth/register`, `POST /api/auth/token` |
| Perfil y cierre de sesión | `/api/user`, `DELETE /api/auth/token` |
| Portal de estudiante | `/api/student/products` y sus rutas de autores y archivos |
| Gestión administrativa | `/api/products`, `/api/references`, `/api/research-groups`, `/api/funding-sources`, `/api/users` |

El inicio de sesión devuelve un token Bearer. El frontend lo guarda en `sessionStorage` y el interceptor HTTP lo adjunta a las solicitudes de la API. Laravel Sanctum y los permisos configurados en el backend autorizan cada operación; las protecciones de rutas del frontend son para navegación y no reemplazan la autorización del servidor. Consulta [`repositoriolic/README.md`](../repositoriolic/README.md) para el detalle de endpoints, roles y configuración del backend.

## Rutas principales

| Ruta | Acceso | Contenido |
| --- | --- | --- |
| `/` | Público | Página de inicio |
| `/login` | Público | Inicio de sesión |
| `/registro` | Público | Registro |
| `/dashboard/referencias` | Administrador | Catálogos y referencias |
| `/dashboard/grupos-investigacion` | Administrador | Grupos de investigación |
| `/dashboard/fuentes-financiacion` | Administrador | Fuentes de financiación |
| `/dashboard/productos` | Administrador | Productos y sus archivos |
| `/dashboard/usuarios` | Administrador | Administración de usuarios |
| `/dashboard/perfil` | Autenticado | Perfil del usuario |
| `/estudiantes/productos` | Estudiante/investigador | Productos propios |
| `/estudiantes/productos/nuevo` | Estudiante/investigador | Registro de un producto |
| `/estudiantes/productos/:id/editar` | Estudiante/investigador | Edición de un producto propio |

## Comandos

Ejecuta estos comandos desde el directorio `frontend`:

```bash
npm start     # Servidor local con recarga automática
npm test      # Pruebas unitarias con Karma y Jasmine
npm run build # Compilación de producción
```

La compilación de producción usa la configuración de Angular y genera los archivos en `dist/repositoriofront/browser/`.

## Entorno de producción

La URL de producción se define en `src/environments/environment.ts`. Actualmente apunta a `https://iurisapp.udenar.edu.co`. Actualiza ese valor para el entorno de despliegue correspondiente antes de compilar; el backend debe estar publicado y permitir las solicitudes del origen donde se aloje el frontend.

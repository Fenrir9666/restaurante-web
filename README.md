# Restaurante ITQ

Frontend de una tienda/restaurante con catálogo, carrito y checkout para clientes, además de herramientas de administración y operación de pedidos. Consume una API ASP.NET Core; la API y su base de datos no están incluidas en este repositorio.

## Stack

- Angular 22 standalone, Router, formularios reactivos e hidratación SSR.
- TypeScript 6 y RxJS 7.
- Angular CLI/build 22.2, Express 5 para el manejador SSR y runtime de Angular para Netlify.
- Vitest mediante el builder de pruebas de Angular.

Las versiones exactas están declaradas en [`package.json`](./package.json). El proyecto no fija una versión de Node en `engines`; utiliza una versión compatible con Angular CLI 22.

## Funcionalidades

- Carta con búsqueda por nombre/descripción, filtro por categoría, imágenes con fallback y detalle individual.
- Carrito persistente en el navegador, cantidades, subtotales y total.
- Registro e inicio de sesión de clientes, checkout, historial de pedidos y edición del perfil.
- Administración de platos y categorías; tableros de cocina/mesero y consulta de pedidos/reportes.
- Rutas con guardas de autenticación y roles. La API debe validar los permisos en el servidor; las guardas del navegador no sustituyen esa autorización.

## Ejecutar en local

Requisitos: Node.js y npm compatibles con Angular CLI 22. El `packageManager` declarado es npm 11.17.0.

```powershell
cd RestauranteItq
npm install
npm start
```

Abre `http://localhost:4200`. Para compilar:

```powershell
npm run build
```

Para ejecutar pruebas unitarias:

```powershell
npm test -- --watch=false
```

El cliente usa `/api` como ruta base (configurada en `src/app/services/api-url.ts`), sin configuración Angular por entorno. El servidor SSR (`src/server.ts`) reenvía `/api/*` a `https://itqrestaurante.doasp.net`; permite sobrescribir el origen con `BACKEND_ORIGIN`, pero solo acepta HTTP para hosts locales. La URL del redirect de respaldo está en `netlify.toml` y debe cambiarse junto con el host SSR si cambia el backend.

## API y contratos configurados

- Catálogo: `GET /api/platos`, `GET /api/platos/{id}` y CRUD de platos.
- Categorías: `GET /api/categorias`, `POST /api/categorias` con `{ "nombre": "..." }`, `PUT /api/categorias/{id}` con `{ "nombre": "..." }` y `DELETE /api/categorias/{id}`.
- Imagen de plato: propiedad JSON `imagenUrl`, una URL HTTP/HTTPS; puede ser nula cuando no hay imagen.
- Sesión, pedidos y reportes: rutas bajo `/api/auth`, `/api/pedidos` y `/api/reportes`.

Los endpoints de escritura de categorías y el campo de imagen son el contrato acordado para este frontend. Deben existir con los mismos verbos, rutas, campos y permisos en el backend .NET. Las categorías con platos asociados pueden ser rechazadas por el backend (por ejemplo, con HTTP 409).

La URL de producción configurada usa HTTPS. La prueba previa de conexión a ese host HTTPS fue reiniciada, por lo que TLS aún debe habilitarse y comprobarse en MonsterASP antes de desplegar; no se usa HTTP público como fallback porque el proxy transporta credenciales y tokens. No se configuran credenciales de prueba en este repositorio: clientes pueden registrarse en `/registro`; las cuentas de administrador, mesero y cocina deben ser proporcionadas o sembradas por el backend.

## Despliegue en Netlify

`netlify.toml` configura el build `npm run build`, publica `dist/RestauranteItq/browser`, instala `@netlify/angular-runtime`, reenvía `/api/*` al backend por HTTPS y sirve la aplicación para rutas del cliente. El manejador SSR contiene el mismo origen backend.

1. Sube el repositorio a GitHub y conecta ese repositorio y la rama deseada en Netlify.
2. Usa la configuración de build/publicación de `netlify.toml`.
3. Comprueba en la URL de Netlify las rutas directas (`/carta`, `/platos/{id}` y rutas protegidas), imágenes, autenticación y llamadas API.
4. Antes de probar login o pedidos, confirma que el backend responde por HTTPS. Revisa los logs de funciones de Netlify y la respuesta del backend, especialmente si cambia el host o devuelve `401`, `403` o `409`.

No se declara un workflow de GitHub Actions en este frontend; la publicación depende de la integración del repositorio con Netlify.

## Publicar cambios

Desde la carpeta del proyecto, después de revisar las modificaciones y ejecutar pruebas/build:

```powershell
git status
git add .
git commit -m "Describe los cambios"
git push origin main
```

Netlify debe iniciar un nuevo deploy al recibir el push en la rama conectada. Comprueba que el deploy finalice sin errores antes de compartir la tienda.

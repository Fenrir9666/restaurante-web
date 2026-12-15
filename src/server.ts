/*
 * Servidor SSR compatible con Netlify.
 *
 * Además de renderizar la aplicación Angular, actúa como proxy para el backend:
 * las peticiones a /api/* se reenvían a BACKEND_ORIGIN. Así el navegador habla
 * siempre con el mismo origen (HTTPS), evitando el bloqueo por "mixed content"
 * y las restricciones CORS del backend.
 */
import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import {
  getAllowedHosts,
  getContext,
  getTrustProxyHeaders,
} from '@netlify/angular-runtime/app-engine.js';

const angularAppEngine = new AngularAppEngine({
  allowedHosts: getAllowedHosts(),
  trustProxyHeaders: getTrustProxyHeaders(),
});

// Backend ASP.NET que expone /auth, /platos, /categorias, /pedidos y /reportes.
const backendUrl = new URL(
  process.env['BACKEND_ORIGIN'] ?? 'http://itqrestaurante.doasp.net',
);
const backendEsLocal = ['localhost', '127.0.0.1', '[::1]'].includes(backendUrl.hostname);
const backendHttpPermitido =
  backendEsLocal || backendUrl.origin === 'http://itqrestaurante.doasp.net';
if (
  (backendUrl.protocol !== 'https:' && !(backendUrl.protocol === 'http:' && backendHttpPermitido)) ||
  backendUrl.username ||
  backendUrl.password ||
  backendUrl.pathname !== '/' ||
  backendUrl.search ||
  backendUrl.hash
) {
  throw new Error(
    'BACKEND_ORIGIN debe ser HTTPS, o HTTP solo para localhost o itqrestaurante.doasp.net, y no puede incluir credenciales ni rutas.',
  );
}
const BACKEND_ORIGIN = backendUrl.origin;
const API_PREFIX = '/api';

// Cabeceras que se reenvían al backend y de vuelta al navegador.
const REQUEST_HEADERS = ['accept', 'authorization', 'content-type', 'accept-language'];
const RESPONSE_HEADERS_OMITIDAS = ['content-encoding', 'content-length', 'transfer-encoding', 'connection'];

async function proxyBackend(request: Request, url: URL): Promise<Response> {
  const destino = `${BACKEND_ORIGIN}${url.pathname.slice(API_PREFIX.length) || '/'}${url.search}`;

  const headers = new Headers();
  for (const nombre of REQUEST_HEADERS) {
    const valor = request.headers.get(nombre);
    if (valor) {
      headers.set(nombre, valor);
    }
  }

  const tieneCuerpo = request.method !== 'GET' && request.method !== 'HEAD';

  try {
    const respuesta = await fetch(destino, {
      method: request.method,
      headers,
      body: tieneCuerpo ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });

    const headersRespuesta = new Headers();
    respuesta.headers.forEach((valor, nombre) => {
      if (!RESPONSE_HEADERS_OMITIDAS.includes(nombre.toLowerCase())) {
        headersRespuesta.set(nombre, valor);
      }
    });
    headersRespuesta.set('cache-control', 'no-store');

    return new Response(respuesta.body, {
      status: respuesta.status,
      statusText: respuesta.statusText,
      headers: headersRespuesta,
    });
  } catch (error) {
    console.error('No se pudo conectar con el backend configurado.', error);
    return Response.json({ mensaje: 'No se pudo conectar con el backend.' }, { status: 502 });
  }
}

export async function netlifyAppEngineHandler(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) {
    return proxyBackend(request, url);
  }

  const context = getContext();
  const result = await angularAppEngine.handle(request, context);
  return result || new Response('Not found', { status: 404 });
}

/**
 * Manejador usado por Angular CLI (dev-server y durante el build).
 */
export const reqHandler = createRequestHandler(netlifyAppEngineHandler);

/*
 * Intercepta las solicitudes HTTP para adjuntar el JWT como credencial Bearer.
 * El token solo se envía al origen configurado del backend para no compartirlo
 * accidentalmente con otros servicios.
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { getStoredToken } from './auth-session';
import { API_BASE_URL } from './api-url';

// Origen del backend autorizado para recibir el token.
const API_ORIGIN = `${API_BASE_URL}/`;

// Recibe la solicitud saliente y next, que permite continuar su envío.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  // Lee el token guardado durante el inicio de sesión.
  const token = getStoredToken();

  // Sin token o si el destino no es el backend, continúa sin modificar la solicitud.
  if (!token || !request.url.startsWith(API_ORIGIN)) {
    return next(request);
  }

  // Las solicitudes son inmutables: se clona para añadir Authorization
  // y se entrega la copia al siguiente paso de la cadena HTTP.
  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};

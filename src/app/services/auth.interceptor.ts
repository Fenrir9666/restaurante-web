/*
 * Intercepta las solicitudes HTTP para adjuntar el JWT como credencial Bearer.
 * El token solo se envía al origen configurado del backend para no compartirlo
 * accidentalmente con otros servicios.
 */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from './auth';
import { getStoredToken } from './auth-session';
import { API_BASE_URL } from './api-url';

// Origen del backend autorizado para recibir el token.
const API_ORIGIN = `${API_BASE_URL}/`;

// Recibe la solicitud saliente y next, que permite continuar su envío.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_ORIGIN)) {
    return next(request);
  }

  const auth = inject(Auth);
  const router = inject(Router);
  let token = getStoredToken();

  if (token && !auth.estaLogueado()) {
    token = null;
    void redirigirAlLogin(router);
  }

  const solicitud = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(solicitud).pipe(
    catchError((error: unknown) => manejarNoAutorizado(error, auth, router)),
  );
};

function manejarNoAutorizado(error: unknown, auth: Auth, router: Router) {
  if (error instanceof HttpErrorResponse && error.status === 401) {
    auth.limpiar();
    void redirigirAlLogin(router);
  }

  return throwError(() => error);
}

function redirigirAlLogin(router: Router): Promise<boolean> {
  if (router.url === '/login' || router.url.startsWith('/login?')) {
    return Promise.resolve(false);
  }

  return router.navigate(['/login'], {
    queryParams: { volver: router.url },
  });
}

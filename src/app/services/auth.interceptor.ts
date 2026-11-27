import { HttpInterceptorFn } from '@angular/common/http';
import { getStoredToken } from './auth-session';

const API_ORIGIN = 'http://localhost:5007/';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = getStoredToken();

  // El JWT solo se envía al backend de la aplicación, nunca a otros orígenes.
  if (!token || !request.url.startsWith(API_ORIGIN)) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};

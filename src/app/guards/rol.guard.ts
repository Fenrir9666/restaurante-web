import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const rolGuard: CanActivateFn = (route) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const roles = route.data['roles'];

  if (
    Array.isArray(roles) &&
    roles.every((rol): rol is string => typeof rol === 'string') &&
    auth.tieneRol(roles)
  ) {
    return true;
  }

  return router.parseUrl('/sin-permiso');
};

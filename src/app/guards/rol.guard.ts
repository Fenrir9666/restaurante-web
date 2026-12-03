import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';

export const rolGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const auth = inject(Auth);
  const requiredRole = route.data['rol'];

  if (!auth.estaLogueado()) {
    return router.parseUrl('/login');
  }

  const requiredRoles =
    typeof requiredRole === 'string'
      ? [requiredRole]
      : Array.isArray(requiredRole)
        ? requiredRole.filter((role): role is string => typeof role === 'string')
        : [];

  if (requiredRoles.some((role) => auth.hasRole(role))) {
    return true;
  }

  return router.parseUrl('/sin-permiso');
};

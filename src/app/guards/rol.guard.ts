import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { getStoredToken, hasRole } from '../services/auth-session';

export const rolGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const requiredRole = route.data['rol'];

  if (!getStoredToken()) {
    return router.parseUrl('/login');
  }

  const requiredRoles =
    typeof requiredRole === 'string'
      ? [requiredRole]
      : Array.isArray(requiredRole)
        ? requiredRole.filter((role): role is string => typeof role === 'string')
        : [];

  if (requiredRoles.some((role) => hasRole(role))) {
    return true;
  }

  return router.parseUrl('/');
};

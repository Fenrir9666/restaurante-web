const ROLE_CLAIMS = [
  'role',
  'roles',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
];

export function getStoredToken(): string | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }

  return localStorage.getItem('token') ?? localStorage.getItem('auth_token');
}

export function storeToken(token: string): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('token', token);
    localStorage.removeItem('auth_token');
  }
}

export function clearStoredToken(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
  }
}

export function getTokenRoles(token: string | null): string[] {
  if (!token) {
    return [];
  }

  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) {
      return [];
    }

    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));

    if (typeof payload !== 'object' || payload === null) {
      return [];
    }

    const claims = payload as Record<string, unknown>;
    return ROLE_CLAIMS.flatMap((claim) => {
      const value = claims[claim];
      if (typeof value === 'string') {
        return [value];
      }
      return Array.isArray(value)
        ? value.filter((role): role is string => typeof role === 'string')
        : [];
    });
  } catch {
    // Un JWT inválido no debe conceder roles ni bloquear el resto de la aplicación.
    return [];
  }
}

export function getTokenSubject(token: string | null): number | null {
  if (!token) {
    return null;
  }

  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) {
      return null;
    }
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const payload: unknown = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0))),
    );
    if (typeof payload !== 'object' || payload === null) {
      return null;
    }
    const claims = payload as Record<string, unknown>;
    const subject =
      claims['sub'] ??
      claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
    const id = typeof subject === 'number' ? subject : Number(subject);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function hasRole(requiredRole: string): boolean {
  return getTokenRoles(getStoredToken()).includes(requiredRole);
}

import { getTokenRoles } from './auth-session';

describe('getTokenRoles', () => {
  it('reads standard, plural, and Microsoft role claims', () => {
    const claims = {
      roles: ['Cajero', 'Administrador'],
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Supervisor',
    };
    const token = `header.${btoa(JSON.stringify(claims))}.signature`;

    expect(getTokenRoles(token)).toEqual([
      'Cajero',
      'Administrador',
      'Supervisor',
    ]);
  });

  it('does not grant roles for a malformed token', () => {
    expect(getTokenRoles('not-a-jwt')).toEqual([]);
  });
});

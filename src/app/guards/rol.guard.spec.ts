import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { rolGuard } from './rol.guard';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('rolGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: RouteStub },
          { path: 'login', component: RouteStub },
          { path: 'sin-permiso', component: RouteStub },
          {
            path: 'report',
            component: RouteStub,
            canActivate: [rolGuard],
            data: { rol: 'Administrador' },
          },
          {
            path: 'orders',
            component: RouteStub,
            canActivate: [rolGuard],
            data: { rol: ['Administrador', 'Mesero', 'Cocina'] },
          },
        ]),
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('redirects users without a session to the login page', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/report');

    expect(router.url).toBe('/login');
  });

  it('redirects a signed-in user without the required role to the home page', async () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Cajero' }))}.signature`;
    localStorage.setItem('token', token);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/report');

    expect(router.url).toBe('/sin-permiso');
  });

  it('allows a user whose JWT contains the required role', async () => {
    const token = `header.${btoa(JSON.stringify({ roles: ['Administrador'] }))}.signature`;
    localStorage.setItem('auth_token', token);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/report');

    expect(router.url).toBe('/report');
  });

  it('allows staff roles configured as a list', async () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Cocina' }))}.signature`;
    localStorage.setItem('token', token);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/orders');

    expect(router.url).toBe('/orders');
  });
});

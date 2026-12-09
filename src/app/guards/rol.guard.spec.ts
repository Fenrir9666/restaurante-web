import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { rolGuard } from './rol.guard';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('rolGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: RouteStub },
          { path: 'login', component: RouteStub },
          { path: 'sin-permiso', component: RouteStub },
          {
            path: 'report',
            component: RouteStub,
            canActivate: [authGuard, rolGuard],
            data: { roles: ['Administrador'] },
          },
          {
            path: 'orders',
            component: RouteStub,
            canActivate: [authGuard, rolGuard],
            data: { roles: ['Administrador', 'Mesero', 'Cocina'] },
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

    expect(router.url).toBe('/login?volver=%2Freport');
  });

  it('redirects a signed-in user without the required role to sin-permiso', async () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Cocina' }))}.signature`;
    localStorage.setItem('token', token);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/report');

    expect(router.url).toBe('/sin-permiso');
  });

  it('allows a user whose JWT contains the required role', async () => {
    const token = `header.${btoa(JSON.stringify({ roles: ['Administrador'] }))}.signature`;
    localStorage.setItem('token', token);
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

import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Auth } from './auth';

describe('Auth', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('stores the login response and updates the current user', () => {
    const auth = TestBed.inject(Auth);
    let response: unknown;
    auth.login('user@example.com', 'password').subscribe((result) => {
      response = result;
    });

    const token = `header.${btoa(JSON.stringify({ role: 'Cajero' }))}.signature`;
    const usuario = { correo: 'user@example.com' };
    const expira = new Date(Date.now() + 60_000).toISOString();
    TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5007/auth/login')
      .flush({ token, expira, usuario });

    expect(response).toEqual({ token, expira, usuario });
    expect(auth.usuario()).toEqual(usuario);
    expect(localStorage.getItem('token')).toBe(token);
    expect(localStorage.getItem('expira')).toBe(expira);
    expect(localStorage.getItem('usuario')).toBe(JSON.stringify(usuario));
    expect(auth.estaLogueado()).toBe(true);

    auth.salir();
    expect(auth.usuario()).toBeNull();
    expect(auth.estaLogueado()).toBe(false);
    expect(localStorage.getItem('expira')).toBeNull();
    expect(localStorage.getItem('usuario')).toBeNull();
  });

  it('clears an expired session when checking its status', () => {
    localStorage.setItem('token', 'expired-token');
    localStorage.setItem('expira', new Date(Date.now() - 1_000).toISOString());
    localStorage.setItem('usuario', JSON.stringify({ correo: 'user@example.com' }));

    const auth = TestBed.inject(Auth);

    expect(auth.estaLogueado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('expira')).toBeNull();
  });

  it('exposes the token role and matches any allowed role', () => {
    const token = `header.${btoa(JSON.stringify({ roles: ['Mesero'] }))}.signature`;
    localStorage.setItem('token', token);
    const auth = TestBed.inject(Auth);

    expect(auth.rol()).toBe('Mesero');
    expect(auth.tieneRol('Cocina', 'Mesero')).toBe(true);
    expect(auth.tieneRol('Administrador')).toBe(false);
  });
});

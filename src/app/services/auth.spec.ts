import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Auth } from './auth';

describe('Auth', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('stores the login response and updates the current user', () => {
    const auth = TestBed.inject(Auth);
    let response: unknown;
    auth.login({ correo: 'user@example.com', password: 'password' }).subscribe((result) => {
      response = result;
    });

    const token = `header.${btoa(JSON.stringify({ role: 'Mesero' }))}.signature`;
    const usuario = { correo: 'user@example.com' };
    const expira = new Date(Date.now() + 60_000).toISOString();
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/login')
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
    const router = TestBed.inject(Router);

    expect(auth.estaLogueado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('expira')).toBeNull();
    expect(router.url).toBe('/');
  });

  it('clears the session without navigating', () => {
    localStorage.setItem('token', 'current-token');
    localStorage.setItem('expira', new Date(Date.now() + 60_000).toISOString());
    localStorage.setItem('usuario', JSON.stringify({ correo: 'user@example.com' }));

    const auth = TestBed.inject(Auth);
    const router = TestBed.inject(Router);

    auth.limpiar();

    expect(auth.token()).toBeNull();
    expect(auth.usuario()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('expira')).toBeNull();
    expect(localStorage.getItem('usuario')).toBeNull();
    expect(router.url).toBe('/');
  });

  it('exposes the token role and matches any allowed role', () => {
    const token = `header.${btoa(JSON.stringify({ roles: ['Mesero'] }))}.signature`;
    localStorage.setItem('token', token);
    const auth = TestBed.inject(Auth);

    expect(auth.rol()).toBe('Mesero');
    expect(auth.tieneRol('Cocina', 'Mesero')).toBe(true);
    expect(auth.tieneRol('Administrador')).toBe(false);
    expect(auth.tieneRol(['Mesero', 'Cocina'])).toBe(true);
    expect(auth.inicio()).toBe('/mesero');
  });

  it('returns the correct landing route for each supported role', () => {
    const auth = TestBed.inject(Auth);
    const httpTesting = TestBed.inject(HttpTestingController);
    const casos = [
      { rol: 'Administrador', ruta: '/panel' },
      { rol: 'Mesero', ruta: '/mesero' },
      { rol: 'Cocina', ruta: '/cocina' },
      { rol: 'Cliente', ruta: '/mis-pedidos' },
    ];

    for (const caso of casos) {
      auth.login({ correo: 'user@example.com', password: 'password' }).subscribe();
      const token = `header.${btoa(JSON.stringify({ role: caso.rol }))}.signature`;
      httpTesting.expectOne('http://itqrestaurante.doasp.net/auth/login').flush({ token });
      expect(auth.inicio()).toBe(caso.ruta);
    }
  });

  it('registers a client and stores the returned session', () => {
    const auth = TestBed.inject(Auth);
    const datos = {
      nombre: 'Ana',
      correo: 'ana@example.com',
      password: 'password123',
      telefono: '5551234567',
      direccion: 'Calle 1',
    };
    let response: unknown;

    auth.registrarCliente(datos).subscribe((result) => {
      response = result;
    });

    const token = `header.${btoa(JSON.stringify({ role: 'Cliente' }))}.signature`;
    const usuario = {
      nombre: 'Ana',
      correo: 'ana@example.com',
      rol: 'Cliente',
    };
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/registro-cliente')
      .flush({ token, usuario });

    expect(response).toEqual({ token, expira: null, usuario });
    expect(auth.rol()).toBe('Cliente');
    expect(localStorage.getItem('token')).toBe(token);
    expect(JSON.parse(localStorage.getItem('usuario') ?? 'null')).toEqual(usuario);
  });

  it('recognizes the client role from the stored user profile', () => {
    localStorage.setItem('token', 'token-without-role-claim');
    localStorage.setItem('usuario', JSON.stringify({ nombre: 'Ana', rol: 'Cliente' }));
    const auth = TestBed.inject(Auth);

    expect(auth.rol()).toBe('Cliente');
    expect(auth.hasRole('Cliente')).toBe(true);
  });

  it('updates and persists the current client profile', () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Cliente' }))}.signature`;
    localStorage.setItem('token', token);
    localStorage.setItem(
      'usuario',
      JSON.stringify({ nombre: 'Ana', correo: 'ana@example.com', rol: 'Cliente' }),
    );
    const auth = TestBed.inject(Auth);
    const datos = {
      nombre: 'Ana Pérez',
      telefono: '5551234567',
      direccion: 'Calle 2',
    };

    auth.actualizarPerfil(datos).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(
      'http://itqrestaurante.doasp.net/auth/perfil',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(datos);
    request.flush(datos);

    expect(auth.usuario()).toEqual({
      nombre: 'Ana Pérez',
      correo: 'ana@example.com',
      rol: 'Cliente',
      telefono: '5551234567',
      direccion: 'Calle 2',
    });
    expect(JSON.parse(localStorage.getItem('usuario') ?? 'null')).toEqual(auth.usuario());
  });
});

import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { Login } from './login';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('Login', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: RouteStub },
          { path: 'panel', component: RouteStub },
          { path: 'mesero', component: RouteStub },
          { path: 'cocina', component: RouteStub },
          { path: 'mis-pedidos', component: RouteStub },
          { path: 'reporte', component: RouteStub },
        ]),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('posts credentials, stores the JWT, and routes administrators to the panel', async () => {
    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance;
    component.credenciales = {
      correo: 'admin@example.com',
      password: 'password',
    };

    component.iniciarSesion();

    const request = TestBed.inject(HttpTestingController).expectOne(
      'http://itqrestaurante.doasp.net/auth/login',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      correo: 'admin@example.com',
      password: 'password',
    });

    const token = `header.${btoa(JSON.stringify({ role: 'Administrador' }))}.signature`;
    request.flush({ token });
    await fixture.whenStable();

    expect(localStorage.getItem('token')).toBe(token);
    expect(TestBed.inject(Router).url).toBe('/panel');
  });

  it('routes each staff role to its own landing screen', async () => {
    const casos = [
      { rol: 'Mesero', ruta: '/mesero' },
      { rol: 'Cocina', ruta: '/cocina' },
    ];

    for (const caso of casos) {
      localStorage.clear();
      const fixture = TestBed.createComponent(Login);
      fixture.componentInstance.credenciales = {
        correo: `${caso.rol.toLowerCase()}@example.com`,
        password: 'password',
      };
      fixture.componentInstance.iniciarSesion();

      const token = `header.${btoa(JSON.stringify({ role: caso.rol }))}.signature`;
      TestBed.inject(HttpTestingController)
        .expectOne('http://itqrestaurante.doasp.net/auth/login')
        .flush({ token });
      await fixture.whenStable();

      expect(TestBed.inject(Router).url).toBe(caso.ruta);
      fixture.destroy();
    }
  });

  it('returns to a requested internal route after login', async () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {
          queryParamMap: convertToParamMap({ volver: '/reporte' }),
        },
      },
    });
    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.credenciales = {
      correo: 'admin@example.com',
      password: 'password',
    };

    fixture.componentInstance.iniciarSesion();
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/login')
      .flush({
        token: `header.${btoa(JSON.stringify({ role: 'Administrador' }))}.signature`,
      });
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/reporte');
  });

  it('uses the role landing route for an external return URL', async () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {
          queryParamMap: convertToParamMap({ volver: '//outside.example' }),
        },
      },
    });
    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.credenciales = {
      correo: 'admin@example.com',
      password: 'password',
    };

    fixture.componentInstance.iniciarSesion();
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/login')
      .flush({
        token: `header.${btoa(JSON.stringify({ role: 'Administrador' }))}.signature`,
      });
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/panel');
  });

  it('routes client accounts to their order history', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.credenciales = {
      correo: 'cliente@example.com',
      password: 'password123',
    };

    fixture.componentInstance.iniciarSesion();
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/login')
      .flush({
        token: `header.${btoa(JSON.stringify({ role: 'Cliente' }))}.signature`,
      });
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/mis-pedidos');
  });
});

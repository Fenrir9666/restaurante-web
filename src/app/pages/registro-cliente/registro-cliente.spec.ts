import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { RegistroCliente } from './registro-cliente';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('RegistroCliente', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RegistroCliente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'confirmar-pedido', component: RouteStub },
          { path: 'mis-pedidos', component: RouteStub },
          { path: 'login', component: RouteStub },
        ]),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('registers the client, stores the session, and returns to checkout', async () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {
          queryParamMap: convertToParamMap({ volver: '/confirmar-pedido' }),
        },
      },
    });
    const fixture = TestBed.createComponent(RegistroCliente);
    fixture.componentInstance.form.setValue({
      nombre: 'Ana',
      correo: 'ana@example.com',
      password: 'password123',
      telefono: '5551234567',
      direccion: 'Calle 1',
    });

    fixture.componentInstance.registrar();
    const token = `header.${btoa(JSON.stringify({ role: 'Cliente' }))}.signature`;
    const request = TestBed.inject(HttpTestingController).expectOne(
      'http://itqrestaurante.doasp.net/auth/registro-cliente',
    );
    expect(request.request.body).toEqual({
      nombre: 'Ana',
      correo: 'ana@example.com',
      password: 'password123',
      telefono: '5551234567',
      direccion: 'Calle 1',
    });
    request.flush({ token, usuario: { nombre: 'Ana', rol: 'Cliente' } });
    await fixture.whenStable();

    expect(localStorage.getItem('token')).toBe(token);
    expect(TestBed.inject(Router).url).toBe('/confirmar-pedido');
  });

  it('shows a useful error when the email is already registered', () => {
    const fixture = TestBed.createComponent(RegistroCliente);
    fixture.componentInstance.form.setValue({
      nombre: 'Ana',
      correo: 'ana@example.com',
      password: 'password123',
      telefono: '5551234567',
      direccion: 'Calle 1',
    });

    fixture.componentInstance.registrar();
    TestBed.inject(HttpTestingController)
      .expectOne('http://itqrestaurante.doasp.net/auth/registro-cliente')
      .flush({}, { status: 409, statusText: 'Conflict' });

    expect(fixture.componentInstance.error()).toContain('Ya existe');
  });
});

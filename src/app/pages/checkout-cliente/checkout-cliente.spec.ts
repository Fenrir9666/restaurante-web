import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Auth } from '../../services/auth';
import { CheckoutCliente } from './checkout-cliente';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('CheckoutCliente', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CheckoutCliente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'mis-pedidos', component: RouteStub }]),
        {
          provide: Auth,
          useValue: {
            usuario: () => ({
              nombre: 'Ana',
              telefono: '5551234567',
              direccion: 'Calle 1',
            }),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('submits the client order, clears the cart, and navigates to history', async () => {
    const fixture = TestBed.createComponent(CheckoutCliente);
    const component = fixture.componentInstance;
    component.carrito.agregar({
      id: 8,
      nombre: 'Sopa',
      descripcion: 'Del día',
      precio: 45,
      categoriaId: 2,
      categoria: 'Entradas',
      disponible: true,
    });
    component.confirmarPedido();

    const request = TestBed.inject(HttpTestingController).expectOne(
      'http://localhost:5007/pedidos',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      tipoPedido: 'Domicilio',
      telefonoContacto: '5551234567',
      direccionEntrega: 'Calle 1',
      notas: null,
      items: [{ platoId: 8, cantidad: 1 }],
    });
    request.flush({});
    await fixture.whenStable();

    expect(component.carrito.items()).toEqual([]);
    expect(TestBed.inject(Router).url).toBe('/mis-pedidos');
  });
});

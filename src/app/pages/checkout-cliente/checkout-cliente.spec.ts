import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '../../services/auth';
import { CheckoutCliente } from './checkout-cliente';

describe('CheckoutCliente', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CheckoutCliente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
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

  it('submits the delivery order, clears the cart, and shows its confirmation', () => {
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

    const request = TestBed.inject(HttpTestingController).expectOne('/api/pedidos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      tipoPedido: 'Domicilio',
      telefonoContacto: '5551234567',
      direccionEntrega: 'Calle 1',
      notas: null,
      items: [{ platoId: 8, cantidad: 1 }],
    });
    request.flush(
      { id: 41, estado: 'Pendiente', total: 45 },
      { status: 201, statusText: 'Created' },
    );

    expect(component.carrito.items()).toEqual([]);
    expect(component.pedidoConfirmado()).toEqual({
      id: 41,
      estado: 'Pendiente',
      total: 45,
    });
  });

  it('submits a table order without delivery contact fields and shows its receipt', () => {
    const component = TestBed.createComponent(CheckoutCliente).componentInstance;
    component.carrito.ponerMesa(5);
    component.carrito.agregar({
      id: 8,
      nombre: 'Sopa',
      descripcion: 'Del día',
      precio: 45,
      categoriaId: 2,
      categoria: 'Entradas',
      disponible: true,
    });
    component.form.controls.telefonoContacto.setValue('');
    component.form.controls.direccionEntrega.setValue('');
    component.form.controls.notas.setValue('Sin cebolla');

    component.confirmarPedido();

    const request = TestBed.inject(HttpTestingController).expectOne('/api/pedidos');
    expect(request.request.body).toEqual({
      tipoPedido: 'Local',
      mesaId: 5,
      notas: 'Sin cebolla',
      items: [{ platoId: 8, cantidad: 1 }],
    });
    request.flush(
      { id: 42, estado: 'Pendiente', total: 45 },
      { status: 201, statusText: 'Created' },
    );

    expect(component.carrito.items()).toEqual([]);
    expect(component.pedidoConfirmado()).toEqual({
      id: 42,
      estado: 'Pendiente',
      total: 45,
    });
    expect(component.carrito.mesa()).toBe(5);
  });

  it('submits a QR order by token and clears the QR context after confirmation', () => {
    const component = TestBed.createComponent(CheckoutCliente).componentInstance;
    component.carrito.ponerMesaQr('mesa-token', {
      mesaId: 6,
      numeroMesa: 3,
      capacidad: 4,
    });
    component.carrito.agregar({
      id: 8,
      nombre: 'Sopa',
      descripcion: 'Del día',
      precio: 45,
      categoriaId: 2,
      categoria: 'Entradas',
      disponible: true,
    });
    component.form.controls.notas.setValue('Sin cebolla');

    component.confirmarPedido();

    const request = TestBed.inject(HttpTestingController).expectOne('/api/pedidos/qr/mesa-token');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      items: [{ platoId: 8, cantidad: 1 }],
      notas: 'Sin cebolla',
    });
    request.flush(
      {
        id: 43,
        mesaId: 6,
        mesaNumero: 3,
        numeroMesa: 3,
        esPedidoQr: true,
        estado: 'Pendiente',
        total: 45,
      },
      { status: 201, statusText: 'Created' },
    );

    expect(component.carrito.items()).toEqual([]);
    expect(component.carrito.mesaQr()).toBeNull();
    expect(component.pedidoConfirmado()?.esPedidoQr).toBe(true);
  });

  it('allows changing or removing the active table before ordering', () => {
    const component = TestBed.createComponent(CheckoutCliente).componentInstance;
    component.carrito.ponerMesa(5);

    component.mesaNueva.setValue(7);
    component.cambiarMesa();
    expect(component.carrito.mesa()).toBe(7);

    component.pedirADomicilio();
    expect(component.carrito.mesa()).toBeNull();
    expect(component.form.controls.tipoPedido.value).toBe('Domicilio');
  });
});

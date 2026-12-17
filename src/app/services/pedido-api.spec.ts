import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PedidoApi } from './pedido-api';

describe('PedidoApi', () => {
  let api: PedidoApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PedidoApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('uses the backend list, create, and state-change routes and DTO fields', () => {
    api.listar('2026-11-27').subscribe();
    const listRequest = httpTesting.expectOne('/api/pedidos?fecha=2026-11-27');
    expect(listRequest.request.method).toBe('GET');
    listRequest.flush([]);

    const pedido = {
      mesaId: 12,
      items: [{ platoId: 4, cantidad: 2 }],
    };
    api.crear(pedido).subscribe();
    const createRequest = httpTesting.expectOne('/api/pedidos');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(pedido);
    createRequest.flush({});

    api.cambiarEstado(9, 'EnPreparacion').subscribe();
    const stateRequest = httpTesting.expectOne('/api/pedidos/9/estado');
    expect(stateRequest.request.method).toBe('PATCH');
    expect(stateRequest.request.body).toEqual({ estado: 'EnPreparacion' });
    stateRequest.flush({});

    api.avanzar(9).subscribe();
    const advanceRequest = httpTesting.expectOne('/api/pedidos/9/avanzar');
    expect(advanceRequest.request.method).toBe('PATCH');
    expect(advanceRequest.request.body).toEqual({});
    advanceRequest.flush({});
  });

  it('uses client-specific order history, creation, and cancellation routes', () => {
    api.misPedidos().subscribe();
    const historyRequest = httpTesting.expectOne('/api/pedidos/mis-pedidos');
    expect(historyRequest.request.method).toBe('GET');
    historyRequest.flush([]);

    const pedidoCliente = {
      tipoPedido: 'Domicilio' as const,
      telefonoContacto: '5551234567',
      direccionEntrega: 'Calle 1',
      notas: 'Llamar al llegar',
      items: [{ platoId: 4, cantidad: 2 }],
    };
    api.crearCliente(pedidoCliente).subscribe();
    const createRequest = httpTesting.expectOne('/api/pedidos');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(pedidoCliente);
    createRequest.flush({});

    api.cancelarPedido(9).subscribe();
    const cancelRequest = httpTesting.expectOne('/api/pedidos/9/cancelar');
    expect(cancelRequest.request.method).toBe('PATCH');
    expect(cancelRequest.request.body).toEqual({});
    cancelRequest.flush({});
  });

  it('creates a public table order with its QR token', () => {
    const pedidoQr = {
      items: [{ platoId: 7, cantidad: 2 }],
      notas: 'Sin cilantro',
    };

    api.crearQr('mesa-token', pedidoQr).subscribe();
    const request = httpTesting.expectOne('/api/pedidos/qr/mesa-token');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(pedidoQr);
    request.flush({ id: 32 }, { status: 201, statusText: 'Created' });
  });
});

import { TestBed } from '@angular/core/testing';
import { Plato } from '../models/plato';
import { Carrito } from './carrito';

describe('Carrito', () => {
  let service: Carrito;
  const plato: Plato = {
    id: 1,
    nombre: 'Sopa',
    descripcion: 'Del día',
    precio: 45,
    categoriaId: 2,
    categoria: 'Entradas',
    disponible: true,
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Carrito);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('calculates quantity and total as items are added or changed', () => {
    service.agregar(plato);
    service.agregar(plato);

    expect(service.cantidad()).toBe(2);
    expect(service.total()).toBe(90);

    service.cambiar(plato.id, -1);
    expect(service.cantidad()).toBe(1);
    expect(service.total()).toBe(45);

    service.quitar(plato.id);
    expect(service.items()).toEqual([]);
  });

  it('adds a selected quantity from a product detail view', () => {
    service.agregar(plato, 3);

    expect(service.items()).toEqual([{ plato, cantidad: 3 }]);
    expect(service.total()).toBe(135);
  });

  it('ignores malformed stored items when restoring the cart', () => {
    localStorage.setItem(
      'carrito',
      JSON.stringify([{ plato, cantidad: 2 }, { plato, cantidad: 0 }, null]),
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Carrito);

    expect(service.items()).toEqual([{ plato, cantidad: 2 }]);
  });

  it('persists and clears the active table', () => {
    service.ponerMesa(5);

    expect(service.mesa()).toBe(5);
    expect(localStorage.getItem('mesa')).toBe('5');

    service.limpiarMesa();
    expect(service.mesa()).toBeNull();
    expect(localStorage.getItem('mesa')).toBeNull();
  });

  it('persists a validated QR table and clears it when switching to a traditional table', () => {
    const mesaQr = { mesaId: 12, numeroMesa: 6, capacidad: 4 };
    service.ponerMesaQr('token-qr', mesaQr);

    expect(service.mesaQr()).toEqual({ tokenQr: 'token-qr', ...mesaQr });
    expect(localStorage.getItem('mesa_qr')).toContain('"tokenQr":"token-qr"');
    expect(service.mesa()).toBeNull();

    service.ponerMesa(3);

    expect(service.mesaQr()).toBeNull();
    expect(localStorage.getItem('mesa_qr')).toBeNull();
    expect(service.mesa()).toBe(3);
  });

  it('restores a valid table from storage and ignores invalid values', () => {
    localStorage.setItem('mesa', '8');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Carrito);

    expect(service.mesa()).toBe(8);

    localStorage.setItem('mesa', '0');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Carrito);
    expect(service.mesa()).toBeNull();
  });

  it('merges guest items into a user cart and resets it on logout', () => {
    service.agregar(plato, 2);
    service.activarUsuario(12);

    expect(service.items()).toEqual([{ plato, cantidad: 2 }]);
    expect(localStorage.getItem('carrito_guest')).toBeNull();

    service.limpiarSesion();
    expect(service.items()).toEqual([]);
    expect(service.cantidad()).toBe(0);
    expect(localStorage.getItem('carrito_usuario_12')).toBeNull();
  });
});

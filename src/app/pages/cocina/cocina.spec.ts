import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Auth } from '../../services/auth';
import { Pedidos } from '../../services/pedidos';
import { Cocina } from './cocina';

describe('Cocina', () => {
  let component: Cocina;
  let fixture: ComponentFixture<Cocina>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cocina],
      providers: [
        { provide: Auth, useValue: { tieneRol: () => true } },
        { provide: Pedidos, useValue: { listar: () => of([]), avanzar: () => of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Cocina);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('groups pedidos in all five workflow columns', () => {
    component.pedidos.set([
      {
        id: 1,
        mesaId: 1,
        mesaNumero: 1,
        usuarioId: 1,
        tipoPedido: 'Local',
        clienteNombre: null,
        telefonoContacto: null,
        direccionEntrega: null,
        notas: null,
        fecha: '2026-01-01T10:00:00',
        estado: 'Confirmado',
        total: 10,
        detalles: [],
      },
      {
        id: 2,
        mesaId: 2,
        mesaNumero: 2,
        usuarioId: 1,
        tipoPedido: 'Local',
        clienteNombre: null,
        telefonoContacto: null,
        direccionEntrega: null,
        notas: null,
        fecha: '2026-01-01T10:00:00',
        estado: 'EnPreparacion',
        total: 10,
        detalles: [],
      },
    ]);

    expect(component.columnas().map((columna) => columna.estado)).toEqual([
      'Pendiente',
      'Confirmado',
      'EnPreparacion',
      'Listo',
      'Entregado',
    ]);
    expect(component.columnas()[1].pedidos.map((pedido) => pedido.id)).toEqual([1]);
    expect(component.columnas()[2].pedidos.map((pedido) => pedido.id)).toEqual([2]);
  });
});

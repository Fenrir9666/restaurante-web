import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Auth } from '../../services/auth';
import { Pedidos } from '../../services/pedidos';
import { Mesero } from './mesero';

describe('Mesero', () => {
  let component: Mesero;
  let fixture: ComponentFixture<Mesero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Mesero],
      providers: [
        { provide: Auth, useValue: { tieneRol: () => true } },
        { provide: Pedidos, useValue: { listar: () => of([]), avanzar: () => of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Mesero);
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
        estado: 'Pendiente',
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
        estado: 'Listo',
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
    expect(component.columnas()[0].pedidos.map((pedido) => pedido.id)).toEqual([1]);
    expect(component.columnas()[3].pedidos.map((pedido) => pedido.id)).toEqual([2]);
  });
});

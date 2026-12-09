import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Plato } from '../../models/plato';
import { MenuApi } from '../../services/menu-api';
import { AdminPlatos } from './admin-platos';

describe('AdminPlatos', () => {
  let component: AdminPlatos;
  let fixture: ComponentFixture<AdminPlatos>;
  const platos: Plato[] = [
    {
      id: 1,
      nombre: 'Sopa de tortilla',
      descripcion: 'Sopa tradicional',
      precio: 80,
      categoriaId: 1,
      categoria: 'Entradas',
      disponible: true,
    },
    {
      id: 2,
      nombre: 'Flan',
      descripcion: 'Flan de vainilla',
      precio: 55,
      categoriaId: 2,
      categoria: 'Postres',
      disponible: true,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPlatos],
      providers: [provideRouter([]), { provide: MenuApi, useValue: { listar: () => of(platos) } }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPlatos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters administrative dishes by name and category', () => {
    component.busqueda.set('flan');
    expect(component.filtrados().map((plato) => plato.id)).toEqual([2]);

    component.busqueda.set('');
    component.categoria.set('Entradas');
    expect(component.filtrados().map((plato) => plato.id)).toEqual([1]);
  });
});

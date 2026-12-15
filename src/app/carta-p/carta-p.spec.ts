import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Plato } from '../models/plato';
import { MenuApi } from '../services/menu-api';
import { CartaP } from './carta-p';

describe('CartaP', () => {
  let component: CartaP;
  let fixture: ComponentFixture<CartaP>;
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
      imports: [CartaP],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: MenuApi,
          useValue: {
            listar: () => of(platos),
            categorias: () =>
              of([
                { id: 1, nombre: 'Entradas' },
                { id: 2, nombre: 'Postres' },
              ]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CartaP);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters dishes and adds them to the shared cart from the card', () => {
    component.busqueda.set('sopa');
    expect(component.filtrados().map((plato) => plato.id)).toEqual([1]);

    component.busqueda.set('tradicional');
    expect(component.filtrados().map((plato) => plato.id)).toEqual([1]);

    component.busqueda.set('');
    component.categoria.set('Postres');
    expect(component.filtrados().map((plato) => plato.id)).toEqual([2]);

    component.categoria.set('');
    fixture.detectChanges();
    const addButton: HTMLButtonElement = fixture.nativeElement.querySelector('.menu-add');
    addButton.click();

    expect(component.carrito.items()).toEqual([{ plato: platos[0], cantidad: 1 }]);
    expect(component.carrito.cantidad()).toBe(1);
    expect(component.carrito.total()).toBe(80);
  });
});

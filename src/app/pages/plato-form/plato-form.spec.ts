import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MenuApi } from '../../services/menu-api';
import { PlatoForm } from './plato-form';

describe('PlatoForm', () => {
  let component: PlatoForm;
  let fixture: ComponentFixture<PlatoForm>;
  let routeId: string | null = null;
  let createCalls = 0;

  beforeEach(async () => {
    routeId = null;
    createCalls = 0;
    await TestBed.configureTestingModule({
      imports: [PlatoForm],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => routeId } } },
        },
        {
          provide: MenuApi,
          useValue: {
            categorias: () => of([{ id: 1, nombre: 'Entradas' }]),
            obtener: () => of({}),
            crear: () => {
              createCalls++;
              return of({});
            },
            actualizar: () => of({}),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlatoForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not treat an invalid route id as a new dish', () => {
    routeId = 'abc';
    const invalidFixture = TestBed.createComponent(PlatoForm);
    const invalidComponent = invalidFixture.componentInstance;

    invalidComponent.guardar();

    expect(invalidComponent.idInvalido).toBe(true);
    expect(createCalls).toBe(0);
    invalidFixture.destroy();
  });
});

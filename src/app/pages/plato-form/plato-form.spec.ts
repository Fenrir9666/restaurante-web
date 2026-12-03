import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MenuApi } from '../../services/menu-api';
import { PlatoForm } from './plato-form';

describe('PlatoForm', () => {
  let component: PlatoForm;
  let fixture: ComponentFixture<PlatoForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlatoForm],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => null } } },
        },
        {
          provide: MenuApi,
          useValue: {
            obtener: () => of({}),
            crear: () => of({}),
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
});

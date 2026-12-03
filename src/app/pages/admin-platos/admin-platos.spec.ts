import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MenuApi } from '../../services/menu-api';
import { AdminPlatos } from './admin-platos';

describe('AdminPlatos', () => {
  let component: AdminPlatos;
  let fixture: ComponentFixture<AdminPlatos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPlatos],
      providers: [
        provideRouter([]),
        { provide: MenuApi, useValue: { listar: () => of([]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPlatos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

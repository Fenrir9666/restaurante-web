import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Mesero } from './mesero';

describe('Mesero', () => {
  let component: Mesero;
  let fixture: ComponentFixture<Mesero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Mesero],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Mesero);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

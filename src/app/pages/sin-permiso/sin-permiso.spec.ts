import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SinPermiso } from './sin-permiso';

describe('SinPermiso', () => {
  let component: SinPermiso;
  let fixture: ComponentFixture<SinPermiso>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SinPermiso],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SinPermiso);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login } from './login';

@Component({ template: '', standalone: true })
class RouteStub {}

describe('Login', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: RouteStub },
          { path: 'reporte', component: RouteStub },
        ]),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('posts credentials, stores the JWT, and routes administrators to the report', async () => {
    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance;
    component.credenciales = {
      correo: 'admin@example.com',
      password: 'password',
    };

    component.iniciarSesion();

    const request = TestBed.inject(HttpTestingController).expectOne(
      'http://localhost:5007/auth/login',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      correo: 'admin@example.com',
      password: 'password',
    });

    const token = `header.${btoa(JSON.stringify({ role: 'Administrador' }))}.signature`;
    request.flush({ token });
    await fixture.whenStable();

    expect(localStorage.getItem('token')).toBe(token);
    expect(TestBed.inject(Router).url).toBe('/reporte');
  });
});

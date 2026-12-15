import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.clear();
    httpTesting.verify();
  });

  it('adds the bearer token to requests for the application API', () => {
    localStorage.setItem('auth_token', 'jwt-token');
    http.get('/api/reportes/dia').subscribe();

    const request = httpTesting.expectOne('/api/reportes/dia');
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    request.flush({});
  });

  it('does not send the token to another origin', () => {
    localStorage.setItem('token', 'jwt-token');
    http.get('https://example.com/data').subscribe();

    const request = httpTesting.expectOne('https://example.com/data');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('clears the session after an API response rejects the token', () => {
    localStorage.setItem('token', 'jwt-token');
    let fallo = false;
    http.get('/api/pedidos').subscribe({ error: () => (fallo = true) });

    httpTesting.expectOne('/api/pedidos').flush(
      { mensaje: 'No autorizado.' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(fallo).toBe(true);
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('clears an expired token before sending the request', () => {
    localStorage.setItem('token', 'jwt-token');
    localStorage.setItem('expira', '2000-01-01T00:00:00.000Z');
    http.get('/api/platos').subscribe();

    const request = httpTesting.expectOne('/api/platos');
    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    request.flush([]);
  });
});

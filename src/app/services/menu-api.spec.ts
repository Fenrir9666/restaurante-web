import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MenuApi } from './menu-api';

describe('MenuApi', () => {
  let service: MenuApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MenuApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('requests platos and categorias from their respective endpoints', () => {
    service.listar().subscribe();
    service.categorias().subscribe();

    httpTesting.expectOne('http://itqrestaurante.doasp.net/platos').flush([]);
    httpTesting.expectOne('http://itqrestaurante.doasp.net/categorias').flush([]);
  });

  it('uses the CRUD endpoints with the supplied plate data', () => {
    const datos = {
      nombre: 'Sopa',
      descripcion: 'Del día',
      precio: 45,
      categoriaId: 2,
    };

    service.obtener(7).subscribe();
    const obtener = httpTesting.expectOne('http://itqrestaurante.doasp.net/platos/7');
    expect(obtener.request.method).toBe('GET');
    obtener.flush({});

    service.crear(datos).subscribe();
    const crear = httpTesting.expectOne('http://itqrestaurante.doasp.net/platos');
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(datos);
    crear.flush({});

    service.actualizar(7, datos).subscribe();
    const actualizar = httpTesting.expectOne('http://itqrestaurante.doasp.net/platos/7');
    expect(actualizar.request.method).toBe('PUT');
    expect(actualizar.request.body).toEqual(datos);
    actualizar.flush({});

    service.eliminar(7).subscribe();
    const eliminar = httpTesting.expectOne('http://itqrestaurante.doasp.net/platos/7');
    expect(eliminar.request.method).toBe('DELETE');
    eliminar.flush(null);
  });
});

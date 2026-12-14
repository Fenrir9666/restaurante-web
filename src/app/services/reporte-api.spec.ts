import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ReporteApi } from './reporte-api';

describe('ReporteApi', () => {
  let service: ReporteApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReporteApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('requests the daily report with an optional date parameter', () => {
    service.obtenerReporte('2026-11-26').subscribe();

    const request = httpTesting.expectOne(
      (req) =>
        req.url === 'http://itqrestaurante.doasp.net/reportes/dia' &&
        req.params.get('fecha') === '2026-11-26',
    );
    request.flush({
      fecha: '2026-11-26',
      totalPedidos: 0,
      totalVendido: 0,
      ticketPromedio: 0,
      topPlatos: [],
      porEstado: [],
    });
  });

  it('omits the date parameter when no date is provided', () => {
    service.obtenerReporte().subscribe();

    const request = httpTesting.expectOne('http://itqrestaurante.doasp.net/reportes/dia');
    expect(request.request.params.has('fecha')).toBe(false);
    request.flush({
      fecha: '2026-11-26',
      totalPedidos: 0,
      totalVendido: 0,
      ticketPromedio: 0,
      topPlatos: [],
      porEstado: [],
    });
  });
});

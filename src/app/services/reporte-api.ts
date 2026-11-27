import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ReporteDia } from '../models/reporte';

@Injectable({ providedIn: 'root' })
export class ReporteApi {
  private http = inject(HttpClient);
  private reporteUrl = 'http://localhost:5007/reportes/dia';

  obtenerReporte(fecha?: string) {
    const params = fecha ? new HttpParams().set('fecha', fecha) : undefined;
    return this.http.get<ReporteDia>(this.reporteUrl, { params });
  }
}

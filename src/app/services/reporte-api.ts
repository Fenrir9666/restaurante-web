/*
 * Servicio que centraliza la petición HTTP del reporte diario.
 * Devuelve los datos tipados como ReporteDia y acepta una fecha opcional
 * para solicitar el reporte de un día concreto.
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ReporteDia } from '../models/reporte';
import { API_BASE_URL } from './api-url';

// Angular crea una instancia compartida disponible en toda la aplicación.
@Injectable({ providedIn: 'root' })
export class ReporteApi {
  // Cliente Angular para realizar solicitudes HTTP.
  private http = inject(HttpClient);

  // Endpoint del backend que entrega el reporte por día.
  private reporteUrl = `${API_BASE_URL}/reportes/dia`;

  // Recibe opcionalmente una fecha y devuelve el Observable de la respuesta.
  obtenerReporte(fecha?: string) {
    // Añade la fecha como parámetro de consulta solo cuando fue proporcionada.
    const params = fecha ? new HttpParams().set('fecha', fecha) : undefined;

    // Solicita el reporte al backend y describe la forma esperada de los datos.
    return this.http.get<ReporteDia>(this.reporteUrl, { params });
  }
}

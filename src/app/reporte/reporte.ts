import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { EstadoConteo, ReporteDia } from '../models/reporte';
import { ReporteApi } from '../services/reporte-api';

@Component({
  imports: [CurrencyPipe, FormsModule],
  selector: 'app-reporte',
  styleUrl: './reporte.css',
  templateUrl: './reporte.html',
})
export class Reporte implements OnDestroy {
  private api = inject(ReporteApi);
  private solicitud?: Subscription;

  fechaSeleccionada = this.fechaLocalActual();
  reporte = signal<ReporteDia | null>(null);
  cargando = signal(false);
  error = signal('');

  constructor() {
    this.consultar();
  }

  ngOnDestroy(): void {
    this.solicitud?.unsubscribe();
  }

  alCambiarFecha(fecha: string): void {
    this.fechaSeleccionada = fecha;
    this.consultar();
  }

  consultar(): void {
    if (!this.fechaSeleccionada) {
      return;
    }

    // Cancela consultas anteriores para que una respuesta vieja no reemplace la fecha actual.
    this.solicitud?.unsubscribe();
    this.cargando.set(true);
    this.error.set('');
    this.reporte.set(null);

    this.solicitud = this.api.obtenerReporte(this.fechaSeleccionada).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(this.mensajeError(error));
        this.cargando.set(false);
      },
    });
  }

  anchoBarra(estado: EstadoConteo): number {
    const conteos = this.reporte()?.porEstado.map((item) => item.cantidad) ?? [];
    const maximo = Math.max(0, ...conteos);
    return maximo > 0 ? (estado.cantidad / maximo) * 100 : 0;
  }

  esDiaSinPedidos(reporte: ReporteDia): boolean {
    return (
      reporte.totalPedidos === 0 &&
      reporte.totalVendido === 0 &&
      reporte.topPlatos.length === 0 &&
      reporte.porEstado.length === 0
    );
  }

  private fechaLocalActual(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }

  private mensajeError(error: HttpErrorResponse): string {
    if (error.status === 403) {
      return 'No tienes permisos para consultar este reporte.';
    }
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }
    return `No se pudo cargar el reporte (error ${error.status}). Inténtalo de nuevo.`;
  }
}

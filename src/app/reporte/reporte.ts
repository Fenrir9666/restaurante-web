/*
 * Componente que consulta y presenta el reporte diario de ventas.
 * Administra la fecha seleccionada, los estados de carga y error, y los datos
 * que la plantilla usa para mostrar el resumen, el Top 5 y las barras por estado.
 */
import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { EstadoConteo, ReporteDia } from '../models/reporte';
import { ReporteApi } from '../services/reporte-api';

// Declara la plantilla, los estilos y las dependencias de visualización.
// CurrencyPipe formatea importes y FormsModule enlaza el filtro de fecha.
@Component({
  imports: [CurrencyPipe, FormsModule],
  selector: 'app-reporte',
  styleUrl: './reporte.css',
  templateUrl: './reporte.html',
})
export class Reporte implements OnDestroy {
  // Servicio que realiza la consulta HTTP al backend.
  private api = inject(ReporteApi);

  // Conserva la solicitud activa para cancelarla al cambiar de fecha o salir.
  private solicitud?: Subscription;

  // Inicializa el filtro con la fecha local actual.
  fechaSeleccionada = this.fechaLocalActual();

  // Señales que mantienen el reporte y los estados visibles sincronizados con la plantilla.
  reporte = signal<ReporteDia | null>(null);
  cargando = signal(false);
  error = signal('');

  // Al crear el componente carga automáticamente el reporte de la fecha inicial.
  constructor() {
    this.consultar();
  }

  // Cancela cualquier petición pendiente cuando Angular destruye el componente.
  ngOnDestroy(): void {
    this.solicitud?.unsubscribe();
  }

  // Recibe la nueva fecha del control y vuelve a solicitar el reporte.
  alCambiarFecha(fecha: string): void {
    this.fechaSeleccionada = fecha;
    this.consultar();
  }

  // Consulta el reporte de la fecha seleccionada y actualiza datos o errores.
  consultar(): void {
    // No se consulta el backend si el campo de fecha está vacío.
    if (!this.fechaSeleccionada) {
      return;
    }

    // Cancela consultas anteriores para que una respuesta vieja no reemplace la fecha actual.
    this.solicitud?.unsubscribe();

    // Limpia el resultado anterior y prepara la interfaz para la nueva respuesta.
    this.cargando.set(true);
    this.error.set('');
    this.reporte.set(null);

    // Se suscribe a la petición para recibir la respuesta o gestionar un error HTTP.
    this.solicitud = this.api.obtenerReporte(this.fechaSeleccionada).subscribe({
      // Guarda los datos recibidos y oculta el indicador de carga.
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },

      // Convierte el error HTTP en un mensaje para la interfaz.
      error: (error: HttpErrorResponse) => {
        this.error.set(this.mensajeError(error));
        this.cargando.set(false);
      },
    });
  }

  // Calcula el ancho porcentual de una barra respecto al estado con más pedidos.
  anchoBarra(estado: EstadoConteo): number {
    // Obtiene las cantidades del reporte actual; usa una lista vacía si aún no hay datos.
    const conteos = this.reporte()?.porEstado.map((item) => item.cantidad) ?? [];

    // Usa la cantidad mayor como referencia para escalar todas las barras.
    const maximo = Math.max(0, ...conteos);

    // Evita dividir entre cero cuando no existen cantidades positivas.
    return maximo > 0 ? (estado.cantidad / maximo) * 100 : 0;
  }

  // Indica si el día no tuvo pedidos, ventas, platos vendidos ni conteos por estado.
  esDiaSinPedidos(reporte: ReporteDia): boolean {
    return (
      reporte.totalPedidos === 0 &&
      reporte.totalVendido === 0 &&
      reporte.topPlatos.length === 0 &&
      reporte.porEstado.length === 0
    );
  }

  // Devuelve la fecha local con el formato yyyy-MM-dd requerido por el control date.
  private fechaLocalActual(): string {
    const hoy = new Date();
    // Completa con cero el mes y el día cuando tienen un solo dígito.
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');

    // Usa componentes locales para evitar desplazamientos por conversión a UTC.
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }

  // Recibe un error HTTP y devuelve un mensaje adecuado para mostrar al usuario.
  private mensajeError(error: HttpErrorResponse): string {
    // El servidor recibió la solicitud, pero el usuario no tiene autorización.
    if (error.status === 403) {
      return 'No tienes permisos para consultar este reporte.';
    }

    // El estado cero suele indicar que el backend no está disponible o no hay conexión.
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }

    // Para los demás errores informa el código HTTP y permite reintentar.
    return `No se pudo cargar el reporte (error ${error.status}). Inténtalo de nuevo.`;
  }
}

import { HttpErrorResponse } from '@angular/common/http';

export function mensajeDeError(error: HttpErrorResponse, accion: string): string {
  if (error.status === 0) {
    return `No se pudo conectar con el servidor para ${accion}.`;
  }
  if (error.status === 400) {
    if (typeof error.error === 'string' && error.error.trim().length > 0) {
      return error.error;
    }
    if (esRegistro(error.error)) {
      const mensaje = error.error['mensaje'] ?? error.error['message'];
      if (typeof mensaje === 'string' && mensaje.trim().length > 0) {
        return mensaje;
      }
    }
    return `Error de validación al ${accion}.`;
  }
  if (error.status === 401) {
    return `Tu sesión no está autorizada para ${accion}.`;
  }
  if (error.status === 403) {
    return `No tienes permisos para ${accion}.`;
  }
  if (error.status === 404) {
    return `No se encontró el recurso para ${accion}.`;
  }
  return `No se pudo ${accion} (error ${error.status}).`;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Plato, PlatoGuardar } from '../models/plato';
import { Categoria } from '../models/categoria';

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private readonly http = inject(HttpClient);
  private readonly platosUrl = 'http://localhost:5007/platos';
  private readonly categoriasUrl = 'http://localhost:5007/categorias';

  // --- Categorías ---
  categorias() {
    return this.http.get<Categoria[]>(this.categoriasUrl);
  }

  // --- Platos (CRUD) ---
  listar() {
    return this.http.get<Plato[]>(this.platosUrl);
  }

  platos() {
    return this.listar();
  }

  obtener(id: number) {
    return this.http.get<Plato>(`${this.platosUrl}/${id}`);
  }

  crear(p: PlatoGuardar) {
    return this.http.post<Plato>(this.platosUrl, p);
  }

  actualizar(id: number, p: PlatoGuardar) {
    return this.http.put<Plato>(`${this.platosUrl}/${id}`, p);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.platosUrl}/${id}`);
  }

  // --- Traducción de códigos HTTP a mensajes claros ---
  mensajesDeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo conectar con el servidor. Verifica que la API esté encendida.';
      case 400:
        return typeof error.error === 'string' && error.error.trim().length > 0
          ? error.error
          : 'Los datos enviados no son válidos. Revisa los campos e intenta de nuevo.';
      case 401:
        return 'Tu sesión no es válida o ha expirado. Inicia sesión nuevamente.';
      case 403:
        return 'No tienes permiso para realizar esta acción (requiere rol Administrador).';
      case 404:
        return 'El plato solicitado no existe o ya fue eliminado.';
      default:
        return `Error inesperado del servidor (${error.status}). Intenta más tarde.`;
    }
  }
}

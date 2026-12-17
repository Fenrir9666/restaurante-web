import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UsuarioAdmin, UsuarioGuardar } from '../models/usuario-admin';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class UsuariosApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/usuarios`;

  listar(filtros: { busqueda?: string; rol?: string; activo?: boolean } = {}) {
    let params = new HttpParams();
    if (filtros.busqueda?.trim()) params = params.set('busqueda', filtros.busqueda.trim());
    if (filtros.rol) params = params.set('rol', filtros.rol);
    if (filtros.activo !== undefined) params = params.set('activo', String(filtros.activo));
    return this.http.get<UsuarioAdmin[]>(this.url, { params });
  }

  crear(usuario: UsuarioGuardar) {
    return this.http.post<UsuarioAdmin>(this.url, usuario);
  }

  actualizar(id: number, usuario: Omit<UsuarioGuardar, 'password'>) {
    return this.http.put<UsuarioAdmin>(`${this.url}/${id}`, usuario);
  }

  cambiarEstado(id: number, activo: boolean) {
    return this.http.patch<UsuarioAdmin>(`${this.url}/${id}/estado`, { activo });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

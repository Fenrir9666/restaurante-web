import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Plato, PlatoGuardar } from '../models/plato';
import { Categoria, CategoriaGuardar } from '../models/categoria';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private readonly http = inject(HttpClient);
  private readonly platosUrl = `${API_BASE_URL}/platos`;
  private readonly categoriasUrl = `${API_BASE_URL}/categorias`;

  // --- Categorías ---
  categorias() {
    return this.http.get<Categoria[]>(this.categoriasUrl);
  }

  crearCategoria(categoria: CategoriaGuardar) {
    return this.http.post<unknown>(this.categoriasUrl, categoria);
  }

  actualizarCategoria(id: number, categoria: CategoriaGuardar) {
    return this.http.put<unknown>(`${this.categoriasUrl}/${id}`, categoria);
  }

  eliminarCategoria(id: number) {
    return this.http.delete<void>(`${this.categoriasUrl}/${id}`);
  }

  // --- Platos (CRUD) ---
  listar() {
    return this.http.get<Plato[]>(this.platosUrl);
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
}

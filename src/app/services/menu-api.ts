import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
}
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Plato } from '../models/plato';
import { Categoria } from '../models/categoria';

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private http = inject(HttpClient);
  private platosUrl = 'http://localhost:5007/platos'; // hasta mientras solo http
  private categoriasUrl = 'http://localhost:5007/categorias'; // hasta mientras solo http

  platos() {
    return this.http.get<Plato[]>(this.platosUrl);
  }

  categorias() {
    return this.http.get<Categoria[]>(this.categoriasUrl);
  }
}
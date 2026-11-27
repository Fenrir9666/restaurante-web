import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MenuApi } from '../services/menu-api';

@Component({
  imports: [],
  selector: 'app-categoria',
  styleUrl: './categoria.css',
  templateUrl: './categoria.html',
})
export class Categoria {
  private api = inject(MenuApi);

  categorias = toSignal(this.api.categorias(), {
    initialValue: [],
  });
}
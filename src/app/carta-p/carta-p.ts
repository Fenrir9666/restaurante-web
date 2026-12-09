import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Plato } from '../models/plato';
import { MenuApi } from '../services/menu-api';
import { TarjetaPlato } from './tarjeta-plato';

@Component({
  imports: [CurrencyPipe, FormsModule, TarjetaPlato],
  selector: 'app-carta-p',
  styleUrl: './carta-p.css',
  templateUrl: './carta-p.html',
})
export class CartaP {
  private readonly api = inject(MenuApi);

  readonly platos = toSignal(this.api.platos(), { initialValue: [] as Plato[] });
  readonly busqueda = signal('');
  readonly categoria = signal('');
  readonly categorias = computed(() =>
    [...new Set(this.platos().map((plato) => plato.categoria))].sort((a, b) => a.localeCompare(b)),
  );
  readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const categoriaSeleccionada = this.categoria();

    return this.platos().filter(
      (plato) =>
        plato.nombre.toLocaleLowerCase().includes(texto) &&
        (!categoriaSeleccionada || plato.categoria === categoriaSeleccionada),
    );
  });
  readonly pedido = signal<Plato[]>([]);
  readonly total = computed(() => this.pedido().reduce((suma, plato) => suma + plato.precio, 0));

  agregarAlPedido(plato: Plato): void {
    this.pedido.update((pedido) => [...pedido, plato]);
  }
}

import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Auth } from '../services/auth';
import { Carrito } from '../services/carrito';
import { MenuApi } from '../services/menu-api';
import { TarjetaPlato } from './tarjeta-plato';

@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink, TarjetaPlato],
  selector: 'app-carta-p',
  styleUrl: './carta-p.css',
  templateUrl: './carta-p.html',
})
export class CartaP {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(MenuApi);
  private readonly auth = inject(Auth);
  readonly carrito = inject(Carrito);

  constructor() {
    const mesa = Number(this.route.snapshot.queryParamMap.get('mesa'));
    if (Number.isInteger(mesa) && mesa > 0) {
      this.carrito.ponerMesa(mesa);
    }
  }

  readonly platos = toSignal(this.api.listar(), { initialValue: [] });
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
  readonly rutaConfirmacion = computed(() =>
    this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina']) ? '/pedido' : '/confirmar-pedido',
  );
}

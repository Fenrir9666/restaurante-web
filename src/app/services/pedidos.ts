import { Injectable, inject } from '@angular/core';
import { PedidoApi } from './pedido-api';

@Injectable({ providedIn: 'root' })
export class Pedidos {
  private readonly api = inject(PedidoApi);

  listar() {
    return this.api.listar();
  }

  avanzar(id: number) {
    return this.api.avanzar(id);
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  CambiarEstadoPedidoDto,
  CrearPedido,
  PedidoRespuesta,
} from '../models/pedido';

@Injectable({ providedIn: 'root' })
export class PedidoApi {
  private readonly http = inject(HttpClient);
  private readonly pedidosUrl = 'http://localhost:5007/pedidos';

  listar(fecha?: string) {
    const params = fecha ? new HttpParams().set('fecha', fecha) : undefined;
    return this.http.get<PedidoRespuesta[]>(this.pedidosUrl, { params });
  }

  crear(pedido: CrearPedido) {
    return this.http.post<PedidoRespuesta>(this.pedidosUrl, pedido);
  }

  cambiarEstado(id: number, estado: CambiarEstadoPedidoDto['estado']) {
    return this.http.patch<PedidoRespuesta>(
      `${this.pedidosUrl}/${id}/estado`,
      { estado },
    );
  }

  avanzar(id: number) {
    return this.http.patch<PedidoRespuesta>(
      `${this.pedidosUrl}/${id}/avanzar`,
      {},
    );
  }
}

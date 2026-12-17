import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  CambiarEstadoPedidoDto,
  CrearPedido,
  CrearPedidoCliente,
  CrearPedidoQr,
  PedidoRespuesta,
} from '../models/pedido';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class PedidoApi {
  private readonly http = inject(HttpClient);
  private readonly pedidosUrl = `${API_BASE_URL}/pedidos`;

  listar(fecha?: string) {
    const params = fecha ? new HttpParams().set('fecha', fecha) : undefined;
    return this.http.get<PedidoRespuesta[]>(this.pedidosUrl, { params });
  }

  misPedidos() {
    return this.http.get<PedidoRespuesta[]>(`${this.pedidosUrl}/mis-pedidos`);
  }

  crear(pedido: CrearPedido) {
    return this.http.post<PedidoRespuesta>(this.pedidosUrl, pedido);
  }

  crearCliente(pedido: CrearPedidoCliente) {
    return this.http.post<PedidoRespuesta>(this.pedidosUrl, pedido);
  }

  crearQr(tokenQr: string, pedido: CrearPedidoQr) {
    return this.http.post<PedidoRespuesta>(
      `${this.pedidosUrl}/qr/${encodeURIComponent(tokenQr)}`,
      pedido,
    );
  }

  cancelarPedido(id: number) {
    return this.http.patch<PedidoRespuesta>(`${this.pedidosUrl}/${id}/cancelar`, {});
  }

  cambiarEstado(id: number, estado: CambiarEstadoPedidoDto['estado']) {
    return this.http.patch<PedidoRespuesta>(`${this.pedidosUrl}/${id}/estado`, { estado });
  }

  avanzar(id: number) {
    return this.http.patch<PedidoRespuesta>(`${this.pedidosUrl}/${id}/avanzar`, {});
  }
}

import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, switchMap, timer } from 'rxjs';
import {
  ESTADOS_TABLERO,
  EstadoTablero,
  modalidadPedido,
  PedidoRespuesta,
} from '../../models/pedido';
import { Auth } from '../../services/auth';
import { mensajeDeError } from '../../services/http-error';
import { Pedidos } from '../../services/pedidos';

interface ColumnaPedidos {
  estado: EstadoTablero;
  pedidos: PedidoRespuesta[];
}

@Component({
  imports: [CurrencyPipe],
  selector: 'app-cocina',
  styleUrl: './cocina.css',
  templateUrl: './cocina.html',
})
export class Cocina {
  readonly auth = inject(Auth);
  private readonly pedidosApi = inject(Pedidos);
  private readonly destroyRef = inject(DestroyRef);

  readonly estados = ESTADOS_TABLERO;
  readonly pedidos = signal<PedidoRespuesta[]>([]);
  readonly columnas = computed<ColumnaPedidos[]>(() => {
    const pedidos = this.pedidos();
    return this.estados.map((estado) => ({
      estado,
      pedidos: pedidos.filter((pedido) => pedido.estado === estado),
    }));
  });
  readonly actualizandoId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');

  modalidad(pedido: PedidoRespuesta): string {
    return modalidadPedido(pedido);
  }

  constructor() {
    timer(0, 10_000)
      .pipe(
        switchMap(() =>
          this.pedidosApi.listar().pipe(
            catchError((error: HttpErrorResponse) => {
              this.error.set(mensajeDeError(error, 'actualizar los pedidos'));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((pedidos) => {
        this.pedidos.set(pedidos);
        this.error.set('');
      });
  }

  avanzar(pedido: PedidoRespuesta): void {
    if (this.actualizandoId() !== null) {
      return;
    }

    this.error.set('');
    this.exito.set('');
    this.actualizandoId.set(pedido.id);
    this.pedidosApi
      .avanzar(pedido.id)
      .pipe(finalize(() => this.actualizandoId.set(null)))
      .subscribe({
        next: (actualizado) => {
          this.pedidos.update((pedidos) =>
            pedidos.map((item) => (item.id === actualizado.id ? actualizado : item)),
          );
          this.exito.set(`Pedido #${actualizado.id}: ${actualizado.estado}.`);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'avanzar el pedido'));
        },
      });
  }
}

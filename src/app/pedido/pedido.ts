import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { Plato } from '../models/plato';
import { ESTADOS_PEDIDO, EstadoPedido, modalidadPedido, PedidoRespuesta } from '../models/pedido';
import { MenuApi } from '../services/menu-api';
import { PedidoApi } from '../services/pedido-api';
import { mensajeDeError } from '../services/http-error';
import { RouterLink } from '@angular/router';
import { Carrito } from '../services/carrito';

interface LineaPedido {
  platoId: number | null;
  cantidad: number;
}

interface ResumenLinea extends LineaPedido {
  indice: number;
  plato: Plato;
  subtotal: number;
}

@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink],
  selector: 'app-pedido',
  styleUrl: './pedido.css',
  templateUrl: './pedido.html',
})
export class Pedido implements OnDestroy {
  private readonly menuApi = inject(MenuApi);
  private readonly pedidoApi = inject(PedidoApi);
  private readonly solicitudes = new Subscription();
  private solicitudPedidos?: Subscription;

  readonly estados = ESTADOS_PEDIDO;
  readonly carrito = inject(Carrito);
  readonly platos = signal<Plato[]>([]);
  readonly pedidos = signal<PedidoRespuesta[]>([]);
  readonly lineas = signal<LineaPedido[]>([{ platoId: null, cantidad: 1 }]);
  readonly platosDisponibles = computed(() => this.platos().filter((plato) => plato.disponible));
  readonly resumen = computed<ResumenLinea[]>(() => {
    const platos = this.platos();
    return this.lineas().flatMap((linea, indice) => {
      const plato = platos.find((item) => item.id === linea.platoId);
      if (!plato || !Number.isInteger(linea.cantidad) || linea.cantidad < 1) {
        return [];
      }

      return [
        {
          ...linea,
          indice,
          plato,
          subtotal: plato.precio * linea.cantidad,
        },
      ];
    });
  });
  readonly total = computed(() => this.resumen().reduce((suma, linea) => suma + linea.subtotal, 0));

  fechaSeleccionada = this.fechaLocalActual();
  mesaId: number | null = null;
  cargandoPlatos = signal(true);
  cargandoPedidos = signal(false);
  guardando = signal(false);
  actualizandoId = signal<number | null>(null);
  errorPlatos = signal('');
  errorPedidos = signal('');
  errorAccion = signal('');
  exito = signal('');

  constructor() {
    this.cargarPlatos();
    this.cargarPedidos();
  }

  ngOnDestroy(): void {
    this.solicitudes.unsubscribe();
  }

  cambiarFecha(fecha: string): void {
    this.fechaSeleccionada = fecha;
    this.cargarPedidos();
  }

  agregarLinea(): void {
    this.lineas.update((lineas) => [...lineas, { platoId: null, cantidad: 1 }]);
  }

  cargarDesdeCarrito(): void {
    const items = this.carrito.items();
    if (items.length === 0) {
      return;
    }

    this.lineas.set(
      items.map((item) => ({
        platoId: item.plato.id,
        cantidad: item.cantidad,
      })),
    );
  }

  quitarLinea(indice: number): void {
    this.lineas.update((lineas) =>
      lineas.length > 1 ? lineas.filter((_, i) => i !== indice) : lineas,
    );
  }

  actualizarPlato(indice: number, platoId: number | string | null): void {
    const id = platoId === null || platoId === '' ? null : Number(platoId);
    this.lineas.update((lineas) =>
      lineas.map((linea, i) =>
        i === indice
          ? { ...linea, platoId: id !== null && Number.isInteger(id) ? id : null }
          : linea,
      ),
    );
  }

  actualizarCantidad(indice: number, cantidad: number | string | null): void {
    const valor = cantidad === null || cantidad === '' ? 0 : Number(cantidad);
    this.lineas.update((lineas) =>
      lineas.map((linea, i) =>
        i === indice ? { ...linea, cantidad: Number.isFinite(valor) ? valor : 0 } : linea,
      ),
    );
  }

  registrarPedido(): void {
    this.errorAccion.set('');
    this.exito.set('');

    if (!this.mesaId || !Number.isInteger(this.mesaId) || this.mesaId < 1) {
      this.errorAccion.set('Ingresa un número de mesa válido.');
      return;
    }

    const lineas = this.lineas();
    const platosDisponibles = new Set(this.platosDisponibles().map((plato) => plato.id));
    const items = lineas.flatMap((linea) =>
      linea.platoId === null ? [] : [{ platoId: linea.platoId, cantidad: linea.cantidad }],
    );

    if (
      items.length === 0 ||
      items.length !== lineas.length ||
      items.some(
        (item) =>
          !platosDisponibles.has(item.platoId) ||
          !Number.isInteger(item.cantidad) ||
          item.cantidad < 1,
      )
    ) {
      this.errorAccion.set('Agrega al menos un plato disponible con cantidad válida.');
      return;
    }

    this.guardando.set(true);
    const solicitud = this.pedidoApi
      .crear({ mesaId: this.mesaId, items })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (pedido) => {
          this.pedidos.update((actuales) => [
            pedido,
            ...actuales.filter((actual) => actual.id !== pedido.id),
          ]);
          this.lineas.set([{ platoId: null, cantidad: 1 }]);
          this.mesaId = null;
          this.exito.set(`Pedido #${pedido.id} registrado correctamente.`);
          this.cargarPedidos();
        },
        error: (error: HttpErrorResponse) => {
          this.errorAccion.set(mensajeDeError(error, 'registrar el pedido'));
        },
      });
    this.solicitudes.add(solicitud);
  }

  cambiarEstado(pedido: PedidoRespuesta, estado: EstadoPedido): void {
    if (estado === pedido.estado || this.actualizandoId() !== null) {
      return;
    }

    this.errorAccion.set('');
    this.exito.set('');
    this.actualizandoId.set(pedido.id);
    const solicitud = this.pedidoApi
      .cambiarEstado(pedido.id, estado)
      .pipe(finalize(() => this.actualizandoId.set(null)))
      .subscribe({
        next: (actualizado) => {
          this.pedidos.update((actuales) =>
            actuales.map((actual) => (actual.id === actualizado.id ? actualizado : actual)),
          );
          this.exito.set(`El pedido #${actualizado.id} ahora está ${actualizado.estado}.`);
        },
        error: (error: HttpErrorResponse) => {
          this.errorAccion.set(mensajeDeError(error, 'actualizar el estado'));
        },
      });
    this.solicitudes.add(solicitud);
  }

  pedidoTrackBy(_: number, pedido: PedidoRespuesta): number {
    return pedido.id;
  }

  modalidad(pedido: PedidoRespuesta): string {
    return modalidadPedido(pedido);
  }

  cargarPlatos(): void {
    this.errorPlatos.set('');
    this.cargandoPlatos.set(true);
    const solicitud = this.menuApi
      .listar()
      .pipe(finalize(() => this.cargandoPlatos.set(false)))
      .subscribe({
        next: (platos) => {
          this.platos.set(platos);
        },
        error: (error: HttpErrorResponse) => {
          this.errorPlatos.set(mensajeDeError(error, 'cargar el menú'));
        },
      });
    this.solicitudes.add(solicitud);
  }

  cargarPedidos(): void {
    if (!this.fechaSeleccionada) {
      return;
    }

    this.solicitudPedidos?.unsubscribe();
    this.cargandoPedidos.set(true);
    this.errorPedidos.set('');
    const solicitud = this.pedidoApi
      .listar(this.fechaSeleccionada)
      .pipe(finalize(() => this.cargandoPedidos.set(false)))
      .subscribe({
        next: (pedidos) => this.pedidos.set(pedidos),
        error: (error: HttpErrorResponse) => {
          this.errorPedidos.set(mensajeDeError(error, 'cargar los pedidos'));
        },
      });
    this.solicitudPedidos = solicitud;
    this.solicitudes.add(solicitud);
  }

  private fechaLocalActual(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }
}

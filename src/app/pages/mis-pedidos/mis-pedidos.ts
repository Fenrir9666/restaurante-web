import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ActualizarPerfilRequest } from '../../models/auth';
import { EstadoPedido, modalidadPedido, PedidoRespuesta } from '../../models/pedido';
import { Auth } from '../../services/auth';
import { mensajeDeError } from '../../services/http-error';
import { PedidoApi } from '../../services/pedido-api';

@Component({
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink],
  selector: 'app-mis-pedidos',
  styleUrl: './mis-pedidos.css',
  templateUrl: './mis-pedidos.html',
})
export class MisPedidos {
  private readonly fb = inject(FormBuilder);
  private readonly pedidoApi = inject(PedidoApi);
  private readonly router = inject(Router);

  readonly auth = inject(Auth);
  readonly pedidos = signal<PedidoRespuesta[]>([]);
  readonly cargando = signal(false);
  readonly cancelandoId = signal<number | null>(null);
  readonly guardandoPerfil = signal(false);
  readonly error = signal('');
  readonly errorPerfil = signal('');
  readonly exito = signal('');
  readonly perfilActualizado = signal('');
  readonly pedidoConfirmado = signal(
    this.router.getCurrentNavigation()?.extras.state?.['pedidoConfirmado'] === true,
  );

  readonly perfilForm = this.fb.nonNullable.group({
    nombre: [this.auth.usuario()?.nombre ?? '', [Validators.required, Validators.maxLength(120)]],
    telefono: [
      this.auth.usuario()?.telefono ?? '',
      [Validators.required, Validators.pattern(/^[+0-9()\s-]{8,20}$/)],
    ],
    direccion: [
      this.auth.usuario()?.direccion ?? '',
      [Validators.required, Validators.maxLength(250)],
    ],
  });

  constructor() {
    this.cargarPedidos();
  }

  cargarPedidos(): void {
    this.error.set('');
    this.cargando.set(true);
    this.pedidoApi
      .misPedidos()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (pedidos) => this.pedidos.set(pedidos),
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'cargar tus pedidos'));
        },
      });
  }

  cancelarPedido(pedido: PedidoRespuesta): void {
    if (pedido.estado !== 'Pendiente' || this.cancelandoId() !== null) {
      return;
    }

    this.exito.set('');
    this.error.set('');
    this.cancelandoId.set(pedido.id);
    this.pedidoApi
      .cancelarPedido(pedido.id)
      .pipe(finalize(() => this.cancelandoId.set(null)))
      .subscribe({
        next: (actualizado) => {
          this.pedidos.update((lista) =>
            lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
          );
          this.exito.set(`El pedido #${actualizado.id} fue cancelado.`);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'cancelar el pedido'));
        },
      });
  }

  actualizarPerfil(): void {
    if (this.guardandoPerfil()) {
      return;
    }
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    this.errorPerfil.set('');
    this.perfilActualizado.set('');
    this.guardandoPerfil.set(true);
    const datos: ActualizarPerfilRequest = this.perfilForm.getRawValue();
    this.auth
      .actualizarPerfil(datos)
      .pipe(finalize(() => this.guardandoPerfil.set(false)))
      .subscribe({
        next: () => this.perfilActualizado.set('Tus datos se actualizaron correctamente.'),
        error: (error: HttpErrorResponse) => {
          this.errorPerfil.set(mensajeDeError(error, 'actualizar tus datos'));
        },
      });
  }

  modalidad(pedido: PedidoRespuesta): string {
    return modalidadPedido(pedido);
  }

  claseEstado(estado: EstadoPedido): string {
    return `status-${estado.toLocaleLowerCase()}`;
  }
}

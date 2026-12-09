import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { TipoPedido } from '../../models/pedido';
import { Auth } from '../../services/auth';
import { Carrito } from '../../services/carrito';
import { mensajeDeError } from '../../services/http-error';
import { PedidoApi } from '../../services/pedido-api';

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  selector: 'app-checkout-cliente',
  styleUrl: './checkout-cliente.css',
  templateUrl: './checkout-cliente.html',
})
export class CheckoutCliente {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly pedidoApi = inject(PedidoApi);
  private readonly router = inject(Router);

  readonly carrito = inject(Carrito);
  readonly guardando = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    tipoPedido: ['Domicilio' as TipoPedido, Validators.required],
    telefonoContacto: [
      this.auth.usuario()?.telefono ?? '',
      [Validators.required, Validators.pattern(/^[+0-9()\s-]{8,20}$/)],
    ],
    direccionEntrega: [this.auth.usuario()?.direccion ?? '', Validators.maxLength(250)],
    notas: ['', Validators.maxLength(500)],
  });

  cambiarCantidad(platoId: number, delta: number): void {
    this.carrito.cambiar(platoId, delta);
  }

  confirmarPedido(): void {
    if (this.guardando()) {
      return;
    }

    if (this.carrito.items().length === 0) {
      this.error.set('Agrega al menos un plato antes de confirmar el pedido.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa el teléfono de contacto y los campos marcados.');
      return;
    }

    const datos = this.form.getRawValue();
    const direccionEntrega = datos.direccionEntrega.trim();
    if (datos.tipoPedido === 'Domicilio' && !direccionEntrega) {
      this.form.controls.direccionEntrega.markAsTouched();
      this.error.set('Ingresa la dirección donde se entregará tu pedido.');
      return;
    }

    this.error.set('');
    this.guardando.set(true);
    this.pedidoApi
      .crearCliente({
        tipoPedido: datos.tipoPedido,
        telefonoContacto: datos.telefonoContacto.trim(),
        direccionEntrega: datos.tipoPedido === 'Domicilio' ? direccionEntrega : null,
        notas: datos.notas.trim() || null,
        items: this.carrito.items().map((item) => ({
          platoId: item.plato.id,
          cantidad: item.cantidad,
        })),
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.carrito.vaciar();
          void this.router.navigateByUrl('/mis-pedidos', {
            state: { pedidoConfirmado: true },
          });
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'confirmar el pedido'));
        },
      });
  }
}

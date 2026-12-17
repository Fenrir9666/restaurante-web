import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PedidoRespuesta, TipoPedido } from '../../models/pedido';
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
  private readonly route = inject(ActivatedRoute);

  readonly carrito = inject(Carrito);
  readonly esPedidoQr = computed(
    () => this.route.snapshot.routeConfig?.path === 'pedido-qr' || this.carrito.mesaQr() !== null,
  );
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly pedidoConfirmado = signal<PedidoRespuesta | null>(null);
  readonly mesaNueva = new FormControl(this.carrito.mesa() ?? 1, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)],
  });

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

  cambiarMesa(): void {
    this.mesaNueva.markAsTouched();
    if (this.mesaNueva.invalid) {
      return;
    }

    this.carrito.ponerMesa(this.mesaNueva.value);
  }

  pedirADomicilio(): void {
    this.carrito.limpiarMesa();
    this.form.controls.tipoPedido.setValue('Domicilio');
  }

  confirmarPedido(): void {
    if (this.guardando()) {
      return;
    }

    if (this.carrito.items().length === 0) {
      this.error.set('Agrega al menos un plato antes de confirmar el pedido.');
      return;
    }

    const datos = this.form.getRawValue();
    const mesaId = this.carrito.mesa();

    if (this.esPedidoQr() && !this.carrito.mesaQr()) {
      this.error.set('No hay una mesa QR validada. Escanea nuevamente el código de tu mesa.');
      return;
    }

    if (!this.esPedidoQr() && mesaId === null) {
      if (this.form.invalid) {
        this.form.markAllAsTouched();
        this.error.set('Revisa el teléfono de contacto y los campos marcados.');
        return;
      }

      const direccionEntrega = datos.direccionEntrega.trim();
      if (datos.tipoPedido === 'Domicilio' && !direccionEntrega) {
        this.form.controls.direccionEntrega.markAsTouched();
        this.error.set('Ingresa la dirección donde se entregará tu pedido.');
        return;
      }
    } else if (!this.esPedidoQr() && this.form.controls.notas.invalid) {
      this.form.controls.notas.markAsTouched();
      this.error.set('Revisa las notas del pedido.');
      return;
    }

    this.error.set('');
    this.guardando.set(true);
    const items = this.carrito.items().map((item) => ({
      platoId: item.plato.id,
      cantidad: item.cantidad,
    }));
    const mesaQr = this.carrito.mesaQr();
    const solicitud =
      this.esPedidoQr() && mesaQr
        ? this.pedidoApi.crearQr(mesaQr.tokenQr, {
            items,
            notas: datos.notas.trim() || null,
          })
        : this.pedidoApi.crearCliente(
            mesaId !== null
              ? {
                  tipoPedido: 'Local',
                  mesaId,
                  notas: datos.notas.trim() || null,
                  items,
                }
              : {
                  tipoPedido: datos.tipoPedido,
                  telefonoContacto: datos.telefonoContacto.trim(),
                  direccionEntrega:
                    datos.tipoPedido === 'Domicilio' ? datos.direccionEntrega.trim() : null,
                  notas: datos.notas.trim() || null,
                  items,
                },
          );

    solicitud.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (respuesta) => {
        this.carrito.vaciar();
        if (this.esPedidoQr()) {
          this.carrito.limpiarMesaQr();
        }
        this.pedidoConfirmado.set(respuesta);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error, 'confirmar el pedido'));
      },
    });
  }
}

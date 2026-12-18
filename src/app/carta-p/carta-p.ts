import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Categoria } from '../models/categoria';
import { Plato } from '../models/plato';
import { Auth } from '../services/auth';
import { Carrito } from '../services/carrito';
import { mensajeDeError } from '../services/http-error';
import { MenuApi } from '../services/menu-api';
import { MesasApi } from '../services/mesas-api';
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
  private readonly mesasApi = inject(MesasApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  readonly carrito = inject(Carrito);

  constructor() {
    const tokenQr = this.route.snapshot.queryParamMap.get('qrToken');
    if (tokenQr !== null) {
      if (tokenQr.trim()) {
        this.validarMesaQr(tokenQr);
      } else {
        this.errorMesaQr.set('El código QR no contiene un token de mesa válido.');
      }
    } else {
      const mesa = Number(this.route.snapshot.queryParamMap.get('mesa'));
      if (Number.isInteger(mesa) && mesa > 0) {
        this.carrito.ponerMesa(mesa);
      }
    }

    this.cargarPlatos();
    this.cargarCategorias();
  }

  readonly platos = signal<Plato[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly cargandoPlatos = signal(true);
  readonly cargandoCategorias = signal(true);
  readonly errorPlatos = signal('');
  readonly errorCategorias = signal('');
  readonly tokenQr = signal('');
  readonly errorMesaQr = signal('');
  readonly cargandoMesaQr = signal(false);
  readonly busqueda = signal('');
  readonly categoria = signal('');
  readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const categoriaSeleccionada = this.categoria();

    return this.platos().filter(
      (plato) =>
        `${plato.nombre} ${plato.descripcion}`.toLocaleLowerCase().includes(texto) &&
        (!categoriaSeleccionada || plato.categoria === categoriaSeleccionada),
    );
  });
  readonly rutaConfirmacion = computed(() =>
    this.carrito.mesaQr()
      ? '/pedido-qr'
      : this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina'])
        ? '/pedido'
        : '/confirmar-pedido',
  );

  seleccionarCategoria(nombre: string): void {
    this.categoria.set(nombre);
  }

  cargarPlatos(): void {
    this.errorPlatos.set('');
    this.cargandoPlatos.set(true);
    this.api
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoPlatos.set(false)),
      )
      .subscribe({
        next: (platos) => this.platos.set(platos),
        error: (error: HttpErrorResponse) =>
          this.errorPlatos.set(mensajeDeError(error, 'cargar la carta')),
      });
  }

  cargarCategorias(): void {
    this.errorCategorias.set('');
    this.cargandoCategorias.set(true);
    this.api
      .categorias()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoCategorias.set(false)),
      )
      .subscribe({
        next: (categorias) => this.categorias.set(categorias),
        error: (error: HttpErrorResponse) =>
          this.errorCategorias.set(mensajeDeError(error, 'cargar las categorías')),
      });
  }

  validarMesaQr(tokenQr = this.tokenQr()): void {
    if (!tokenQr.trim()) {
      this.errorMesaQr.set('El código QR no contiene un token de mesa válido.');
      return;
    }

    this.tokenQr.set(tokenQr);
    this.errorMesaQr.set('');
    this.cargandoMesaQr.set(true);
    this.carrito.limpiarMesaQr();
    this.mesasApi
      .consultarQr(tokenQr)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoMesaQr.set(false)),
      )
      .subscribe({
        next: (mesa) => this.carrito.ponerMesaQr(tokenQr, mesa),
        error: (error: HttpErrorResponse) => {
          this.carrito.limpiarMesaQr();
          this.errorMesaQr.set(mensajeDeError(error, 'validar la mesa del código QR'));
        },
      });
  }
}

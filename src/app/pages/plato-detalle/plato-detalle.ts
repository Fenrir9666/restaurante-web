import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs';
import { Plato } from '../../models/plato';
import { Carrito } from '../../services/carrito';
import { mensajeDeError } from '../../services/http-error';
import { MenuApi } from '../../services/menu-api';

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  selector: 'app-plato-detalle',
  styleUrl: './plato-detalle.css',
  templateUrl: './plato-detalle.html',
})
export class PlatoDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);
  private solicitudPlato?: Subscription;
  private solicitudGaleria?: Subscription;
  readonly carrito = inject(Carrito);

  id: number | null = null;
  readonly plato = signal<Plato | null>(null);
  readonly platosCategoria = signal<Plato[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly errorGaleria = signal('');
  readonly agregado = signal(false);
  readonly cantidad = new FormControl(1, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)],
  });
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((parametros) => {
      this.id = this.leerId(parametros.get('id'));
      this.agregado.set(false);
      this.cantidad.setValue(1);

      if (this.id === null) {
        this.solicitudPlato?.unsubscribe();
        this.solicitudGaleria?.unsubscribe();
        this.cargando.set(false);
        this.plato.set(null);
        this.platosCategoria.set([]);
        this.error.set('El identificador del plato no es válido.');
        return;
      }

      const cargado = this.platosCategoria().find((item) => item.id === this.id);
      if (cargado) {
        this.solicitudPlato?.unsubscribe();
        this.solicitudGaleria?.unsubscribe();
        this.cargando.set(false);
        this.error.set('');
        this.plato.set(cargado);
        return;
      }

      this.plato.set(null);
      this.platosCategoria.set([]);
      this.cargar();
    });
  }

  get queryParams() {
    return this.route.snapshot.queryParams;
  }

  cargar(): void {
    if (this.id === null) {
      return;
    }
    this.solicitudPlato?.unsubscribe();
    this.solicitudGaleria?.unsubscribe();
    this.error.set('');
    this.errorGaleria.set('');
    this.cargando.set(true);
    this.solicitudPlato = this.api
      .obtener(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (plato) => {
          this.plato.set(plato);
          this.cargarGaleria(plato);
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar el detalle del plato')),
      });
  }

  cargarGaleria(plato: Plato): void {
    this.errorGaleria.set('');
    this.solicitudGaleria?.unsubscribe();
    this.solicitudGaleria = this.api
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (platos) => {
          const relacionados = platos.filter(
            (item) => item.categoriaId === plato.categoriaId,
          );
          this.platosCategoria.set(
            relacionados.some((item) => item.id === plato.id)
              ? relacionados
              : [...relacionados, plato],
          );
        },
        error: (error: HttpErrorResponse) =>
          this.errorGaleria.set(mensajeDeError(error, 'cargar platos de la misma categoría')),
      });
  }

  anterior(): Plato | null {
    return this.platoAdyacente(-1);
  }

  siguiente(): Plato | null {
    return this.platoAdyacente(1);
  }

  navegarA(plato: Plato | null): void {
    if (!plato) {
      return;
    }

    void this.router.navigate(['/platos', plato.id], {
      queryParams: this.route.snapshot.queryParams,
    });
  }

  agregarAlCarrito(): void {
    const plato = this.plato();
    if (!plato || !plato.disponible) {
      return;
    }
    if (this.cantidad.invalid) {
      this.cantidad.markAsTouched();
      return;
    }

    this.carrito.agregar(plato, this.cantidad.value);
    this.agregado.set(true);
  }

  usarImagenAlternativa(event: Event): void {
    const imagen = event.target as HTMLImageElement;
    if (imagen.getAttribute('src') === this.imagenAlternativa) {
      imagen.removeAttribute('src');
      return;
    }
    imagen.src = this.imagenAlternativa;
  }

  private leerId(parametro: string | null): number | null {
    if (parametro === null || !/^[1-9]\d*$/.test(parametro)) {
      return null;
    }

    const id = Number(parametro);
    return Number.isSafeInteger(id) ? id : null;
  }

  private platoAdyacente(direccion: -1 | 1): Plato | null {
    const platos = this.platosCategoria();
    const activo = this.plato();
    if (!activo || platos.length < 2) {
      return null;
    }

    const indice = platos.findIndex((item) => item.id === activo.id);
    if (indice < 0) {
      return null;
    }

    return platos[(indice + direccion + platos.length) % platos.length];
  }
}

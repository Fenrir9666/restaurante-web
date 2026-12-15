import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly carrito = inject(Carrito);

  readonly id = this.leerId();
  readonly plato = signal<Plato | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly agregado = signal(false);
  readonly cantidad = new FormControl(1, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)],
  });
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  constructor() {
    if (this.id === null) {
      this.error.set('El identificador del plato no es válido.');
      return;
    }

    this.cargar();
  }

  cargar(): void {
    if (this.id === null) {
      return;
    }
    this.error.set('');
    this.cargando.set(true);
    this.api
      .obtener(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (plato) => this.plato.set(plato),
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar el detalle del plato')),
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

  private leerId(): number | null {
    const parametro = this.route.snapshot.paramMap.get('id');
    if (parametro === null || !/^[1-9]\d*$/.test(parametro)) {
      return null;
    }

    const id = Number(parametro);
    return Number.isSafeInteger(id) ? id : null;
  }
}

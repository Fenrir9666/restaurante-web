import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from './services/auth';
import { MenuApi } from './services/menu-api';
import { Plato } from './models/plato';
import { RESTAURANTE } from './config/restaurante';
import { Carrito } from './services/carrito';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './inicio.css',
  templateUrl: './inicio.html',
})
export class Inicio {
  private readonly auth = inject(Auth);
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly carrito = inject(Carrito);
  readonly restaurante = RESTAURANTE;
  readonly platos = signal<Plato[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly slide = signal(0);
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  readonly destacados = computed(() => {
    const catalogo = this.platos();
    if (RESTAURANTE.destacadosIds.length > 0) {
      const seleccion = RESTAURANTE.destacadosIds
        .map((id) => catalogo.find((plato) => plato.id === id))
        .filter((plato): plato is Plato => Boolean(plato));
      if (seleccion.length > 0) {
        return seleccion;
      }
    }
    return catalogo.filter((plato) => plato.disponible).slice(0, 6);
  });

  readonly slideActual = computed(() => {
    const destacados = this.destacados();
    return destacados.length > 0 ? destacados[this.slide() % destacados.length] : null;
  });

  readonly promociones = computed(() =>
    RESTAURANTE.promociones
      .map((promocion) => {
        const plato = this.platos().find((item) => item.id === promocion.platoId);
        return plato ? { plato, descuento: promocion.descuentoPorcentaje } : null;
      })
      .filter(
        (promocion): promocion is { plato: Plato; descuento: number } => promocion !== null,
      ),
  );

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.error.set('');
    this.cargando.set(true);
    this.api
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (platos) => {
          this.platos.set(platos);
          this.slide.set(0);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set('No se pudo cargar el menú. Puedes explorar la carta completa.');
        },
      });
  }

  moverSlide(delta: number): void {
    const total = this.destacados().length;
    if (total === 0) return;
    this.slide.set((this.slide() + delta + total) % total);
  }

  agregar(plato: Plato): void {
    if (plato.disponible) {
      this.carrito.agregar(plato);
    }
  }

  usarImagenAlternativa(event: Event): void {
    const imagen = event.target as HTMLImageElement;
    if (imagen.getAttribute('src') === this.imagenAlternativa) {
      return;
    }
    imagen.src = this.imagenAlternativa;
  }

  readonly rutaPedidos = computed(() => {
    if (this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina'])) {
      return '/pedido';
    }
    return this.auth.hasRole('Cliente') ? '/mis-pedidos' : '/carta';
  });
}

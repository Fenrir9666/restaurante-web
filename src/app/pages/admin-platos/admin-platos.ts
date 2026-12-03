import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Plato } from '../../models/plato';
import { MenuApi } from '../../services/menu-api';
import { mensajeDeError } from '../../services/pedidos';

@Component({
  imports: [CurrencyPipe, RouterLink],
  selector: 'app-admin-platos',
  styleUrl: './admin-platos.css',
  templateUrl: './admin-platos.html',
})
export class AdminPlatos {
  private readonly menuApi = inject(MenuApi);

  readonly platos = signal<Plato[]>([]);
  readonly cargando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly error = signal('');

  constructor() {
    this.cargarPlatos();
  }

  cargarPlatos(): void {
    this.error.set('');
    this.cargando.set(true);
    this.menuApi
      .listar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (platos) => this.platos.set(platos),
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'cargar los platos'));
        },
      });
  }

  eliminar(plato: Plato): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.error.set('');
    this.eliminandoId.set(plato.id);
    this.menuApi
      .eliminar(plato.id)
      .pipe(finalize(() => this.eliminandoId.set(null)))
      .subscribe({
        next: () => this.cargarPlatos(),
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'eliminar el plato'));
        },
      });
  }
}

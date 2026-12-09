import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from './services/auth';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  styleUrl: './inicio.css',
  templateUrl: './inicio.html',
})
export class Inicio {
  private readonly auth = inject(Auth);

  readonly rutaPedidos = computed(() => {
    if (this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina'])) {
      return '/pedido';
    }
    return this.auth.hasRole('Cliente') ? '/mis-pedidos' : '/carta';
  });
}

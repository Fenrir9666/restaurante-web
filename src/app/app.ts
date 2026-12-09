import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Auth } from './services/auth';
import { Carrito } from './services/carrito';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('RestauranteItq');
  readonly auth = inject(Auth);
  readonly carrito = inject(Carrito);
  readonly menuAbierto = signal(false);

  protected get esAdministrador(): boolean {
    return this.auth.hasRole('Administrador');
  }

  protected get estaAutenticado(): boolean {
    return this.auth.estaLogueado();
  }

  protected get esCliente(): boolean {
    return this.estaAutenticado && this.auth.hasRole('Cliente');
  }

  protected get esPersonal(): boolean {
    return this.estaAutenticado && this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina']);
  }

  protected get rutaCarrito(): string {
    return this.esPersonal ? '/pedido' : '/confirmar-pedido';
  }

  protected tieneRol(roles: readonly string[] | string, ...rolesAdicionales: string[]): boolean {
    return this.auth.tieneRol(roles, ...rolesAdicionales);
  }

  protected cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  protected toggleMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  protected salir(): void {
    this.auth.salir();
  }
}

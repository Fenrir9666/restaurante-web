import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Auth } from './services/auth';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('RestauranteItq');
  private readonly router = inject(Router);
  readonly auth = inject(Auth);

  protected get esAdministrador(): boolean {
    return this.auth.hasRole('Administrador');
  }

  protected get estaAutenticado(): boolean {
    return this.auth.estaLogueado();
  }

  protected tieneRol(...roles: string[]): boolean {
    return this.auth.tieneRol(...roles);
  }

  protected cerrarSesion(): void {
    this.auth.salir();
    void this.router.navigateByUrl('/');
  }
}

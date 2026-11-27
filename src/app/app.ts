import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { clearStoredToken, getStoredToken, hasRole } from './services/auth-session';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('RestauranteItq');
  private readonly router = inject(Router);

  protected get esAdministrador(): boolean {
    return hasRole('Administrador');
  }

  protected get estaAutenticado(): boolean {
    return !!getStoredToken();
  }

  protected cerrarSesion(): void {
    clearStoredToken();
    void this.router.navigateByUrl('/');
  }
}

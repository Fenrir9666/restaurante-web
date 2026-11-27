import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { hasRole, storeToken } from '../services/auth-session';

interface LoginCredentials {
  correo: string;
  password: string;
}

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  credenciales: LoginCredentials = { correo: '', password: '' };
  cargando = signal(false);
  error = signal('');

  iniciarSesion(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.http
      .post<unknown>('http://localhost:5007/auth/login', this.credenciales)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (respuesta) => {
          const token = this.extraerToken(respuesta);
          if (!token) {
            this.error.set('El servidor no devolvió un token de acceso válido.');
            return;
          }

          storeToken(token);
          void this.router.navigateByUrl(
            hasRole('Administrador') ? '/reporte' : '/',
          );
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.mensajeError(error));
        },
      });
  }

  private extraerToken(respuesta: unknown): string | null {
    if (typeof respuesta !== 'object' || respuesta === null) {
      return null;
    }

    const datos = respuesta as Record<string, unknown>;
    const token = datos['token'] ?? datos['accessToken'] ?? datos['access_token'];
    return typeof token === 'string' && token.length > 0 ? token : null;
  }

  private mensajeError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Inténtalo de nuevo.';
    }
    if (error.status === 401) {
      return 'El correo o la contraseña no son correctos.';
    }
    return `No se pudo iniciar sesión (error ${error.status}). Inténtalo de nuevo.`;
  }
}

import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from '../services/auth';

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
  private readonly auth = inject(Auth);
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

    this.auth
      .login(this.credenciales.correo, this.credenciales.password)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (!respuesta.token) {
            this.error.set('El servidor no devolvió un token de acceso válido.');
            return;
          }

          void this.router.navigateByUrl(
            this.auth.hasRole('Administrador') ? '/reporte' : '/',
          );
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.mensajeError(error));
        },
      });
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

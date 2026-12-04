import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { LoginCredenciales } from '../models/auth';
import { Auth } from '../services/auth';

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  credenciales: LoginCredenciales = { correo: '', password: '' };
  cargando = signal(false);
  error = signal('');

  iniciarSesion(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.auth
      .login(this.credenciales)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (!respuesta.token) {
            this.error.set('El servidor no devolvió un token de acceso válido.');
            return;
          }

          void this.router.navigateByUrl(this.auth.inicio());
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

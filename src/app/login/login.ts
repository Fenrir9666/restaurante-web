import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { LoginCredenciales } from '../models/auth';
import { Auth } from '../services/auth';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly volver = this.route.snapshot.queryParamMap.get('volver');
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

          const volver = this.route.snapshot.queryParamMap.get('volver');
          const destino =
            volver?.startsWith('/') && !volver.startsWith('//') ? volver : this.auth.inicio();
          void this.router.navigateByUrl(destino);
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

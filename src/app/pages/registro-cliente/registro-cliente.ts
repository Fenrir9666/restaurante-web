import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { RegistroClienteRequest } from '../../models/auth';
import { Auth } from '../../services/auth';
import { mensajeDeError } from '../../services/http-error';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-registro-cliente',
  styleUrl: './registro-cliente.css',
  templateUrl: './registro-cliente.html',
})
export class RegistroCliente {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly guardando = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[+0-9()\s-]{8,20}$/)]],
    direccion: ['', [Validators.required, Validators.maxLength(250)]],
  });

  registrar(): void {
    if (this.guardando()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set('');
    this.guardando.set(true);
    const datos: RegistroClienteRequest = this.form.getRawValue();

    this.auth
      .registrarCliente(datos)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (!respuesta.token) {
            this.error.set(
              'La cuenta se registró, pero el servidor no devolvió una sesión válida. Inicia sesión.',
            );
            return;
          }

          const volver = this.route.snapshot.queryParamMap.get('volver');
          const destino =
            volver?.startsWith('/') && !volver.startsWith('//') ? volver : this.auth.inicio();
          void this.router.navigateByUrl(destino);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(
            error.status === 409
              ? 'Ya existe una cuenta con ese correo electrónico.'
              : mensajeDeError(error, 'registrar la cuenta'),
          );
        },
      });
  }
}

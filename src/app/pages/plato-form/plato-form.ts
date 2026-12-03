import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../services/pedidos';
import { MenuApi } from '../../services/menu-api';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-plato-form',
  styleUrl: './plato-form.css',
  templateUrl: './plato-form.html',
})
export class PlatoForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly platos = inject(MenuApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly id = this.leerId();
  readonly error = signal('');
  readonly guardando = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(250)]],
    precio: [0, [Validators.required, Validators.min(0.01)]],
    categoriaId: [1, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    if (this.id === null) {
      return;
    }

    this.platos.obtener(this.id).subscribe({
      next: (plato) => this.form.patchValue(plato),
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error, 'cargar el plato'));
      },
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    const datos = this.form.getRawValue();
    const peticion = this.id === null
      ? this.platos.crear(datos)
      : this.platos.actualizar(this.id, datos);

    peticion
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/admin/platos']);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'guardar el plato'));
        },
      });
  }

  private leerId(): number | null {
    const parametro = this.route.snapshot.paramMap.get('id');
    if (parametro === null) {
      return null;
    }

    const id = Number(parametro);
    return Number.isInteger(id) && id > 0 ? id : null;
  }
}

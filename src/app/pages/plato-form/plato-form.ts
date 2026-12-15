import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Categoria } from '../../models/categoria';
import { PlatoGuardar } from '../../models/plato';
import { MenuApi } from '../../services/menu-api';
import { mensajeDeError } from '../../services/http-error';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-plato-form',
  styleUrl: './plato-form.css',
  templateUrl: './plato-form.html',
})
export class PlatoForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly platos = inject(MenuApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = this.leerId();
  readonly idInvalido = this.route.snapshot.paramMap.get('id') !== null && this.id === null;
  readonly categorias = signal<Categoria[]>([]);
  readonly cargandoCategorias = signal(false);
  readonly cargandoPlato = signal(false);
  readonly error = signal('');
  readonly errorCategorias = signal('');
  readonly guardando = signal(false);
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(250)]],
    precio: [0, [Validators.required, Validators.min(0.01)]],
    categoriaId: [0, [Validators.required, Validators.min(1)]],
    imagenUrl: ['', [Validators.maxLength(2048), Validators.pattern(/^https?:\/\/\S+$/i)]],
  });

  ngOnInit(): void {
    if (this.idInvalido) {
      this.error.set('El identificador del plato no es válido.');
      return;
    }

    this.cargarCategorias();
    if (this.id !== null) {
      this.cargarPlato();
    }
  }

  cargarCategorias(): void {
    this.errorCategorias.set('');
    this.cargandoCategorias.set(true);
    this.platos
      .categorias()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoCategorias.set(false)),
      )
      .subscribe({
        next: (categorias) => this.categorias.set(categorias),
        error: (error: HttpErrorResponse) =>
          this.errorCategorias.set(mensajeDeError(error, 'cargar las categorías')),
      });
  }

  cargarPlato(): void {
    if (this.id === null) {
      return;
    }
    this.error.set('');
    this.cargandoPlato.set(true);
    this.platos
      .obtener(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoPlato.set(false)),
      )
      .subscribe({
        next: (plato) => {
          this.form.patchValue({
            nombre: plato.nombre,
            descripcion: plato.descripcion,
            precio: plato.precio,
            categoriaId: plato.categoriaId,
            imagenUrl: plato.imagenUrl ?? '',
          });
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar el plato')),
      });
  }

  guardar(): void {
    if (this.idInvalido || this.guardando()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datosFormulario = this.form.getRawValue();
    if (!this.categorias().some((categoria) => categoria.id === datosFormulario.categoriaId)) {
      this.form.controls.categoriaId.markAsTouched();
      this.error.set('Selecciona una categoría existente.');
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    const datos: PlatoGuardar = {
      ...datosFormulario,
      imagenUrl: datosFormulario.imagenUrl.trim() || null,
    };
    const peticion =
      this.id === null ? this.platos.crear(datos) : this.platos.actualizar(this.id, datos);

    peticion
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/admin/platos']);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'guardar el plato'));
        },
      });
  }

  usarImagenAlternativa(event: Event): void {
    const imagen = event.target as HTMLImageElement;
    if (imagen.getAttribute('src') === this.imagenAlternativa) {
      imagen.removeAttribute('src');
      return;
    }
    imagen.src = this.imagenAlternativa;
  }

  private leerId(): number | null {
    const parametro = this.route.snapshot.paramMap.get('id');
    if (parametro === null || !/^[1-9]\d*$/.test(parametro)) {
      return null;
    }

    const id = Number(parametro);
    return Number.isSafeInteger(id) ? id : null;
  }
}

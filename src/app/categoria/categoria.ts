import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Categoria as CategoriaModelo } from '../models/categoria';
import { mensajeDeError } from '../services/http-error';
import { MenuApi } from '../services/menu-api';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-categoria',
  styleUrl: './categoria.css',
  templateUrl: './categoria.html',
})
export class Categoria {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = signal<CategoriaModelo[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly confirmarId = signal<number | null>(null);
  readonly formularioVisible = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
  });

  constructor() {
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    this.error.set('');
    this.cargando.set(true);
    this.api
      .categorias()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (categorias) => this.categorias.set(categorias),
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar las categorías')),
      });
  }

  nuevaCategoria(): void {
    this.limpiarFormulario();
    this.formularioVisible.set(true);
  }

  editar(categoria: CategoriaModelo): void {
    this.error.set('');
    this.exito.set('');
    this.editandoId.set(categoria.id);
    this.form.setValue({ nombre: categoria.nombre });
    this.formularioVisible.set(true);
  }

  cancelarEdicion(): void {
    this.limpiarFormulario();
    this.formularioVisible.set(false);
  }

  guardar(): void {
    if (this.guardando()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set('');
    this.exito.set('');
    this.guardando.set(true);
    const datos = { nombre: this.form.controls.nombre.value.trim() };
    if (!datos.nombre) {
      this.form.controls.nombre.setErrors({ required: true });
      this.form.controls.nombre.markAsTouched();
      this.guardando.set(false);
      return;
    }

    const id = this.editandoId();
    const peticion =
      id === null ? this.api.crearCategoria(datos) : this.api.actualizarCategoria(id, datos);

    peticion
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => {
          this.exito.set(
            id === null
              ? `La categoría "${datos.nombre}" se creó correctamente.`
              : `La categoría "${datos.nombre}" se actualizó correctamente.`,
          );
          this.limpiarFormulario();
          this.formularioVisible.set(false);
          this.cargarCategorias();
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'guardar la categoría')),
      });
  }

  eliminar(categoria: CategoriaModelo): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.error.set('');
    this.exito.set('');
    this.eliminandoId.set(categoria.id);
    this.api
      .eliminarCategoria(categoria.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.eliminandoId.set(null)),
      )
      .subscribe({
        next: () => {
          this.categorias.update((actuales) =>
            actuales.filter((actual) => actual.id !== categoria.id),
          );
          this.confirmarId.set(null);
          this.exito.set(`La categoría "${categoria.nombre}" se eliminó.`);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'eliminar la categoría'));
          this.confirmarId.set(null);
        },
      });
  }

  private limpiarFormulario(): void {
    this.editandoId.set(null);
    this.form.reset({ nombre: '' });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }
}

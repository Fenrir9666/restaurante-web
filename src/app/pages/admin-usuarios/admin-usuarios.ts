import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Auth } from '../../services/auth';
import { getTokenSubject } from '../../services/auth-session';
import { mensajeDeError } from '../../services/http-error';
import { UsuariosApi } from '../../services/usuarios-api';
import { RolAdministrable, UsuarioAdmin } from '../../models/usuario-admin';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  selector: 'app-admin-usuarios',
  templateUrl: './admin-usuarios.html',
  styleUrl: './admin-usuarios.css',
})
export class AdminUsuarios {
  private readonly api = inject(UsuariosApi);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuarios = signal<UsuarioAdmin[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly procesandoId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly busqueda = signal('');
  readonly rolFiltro = signal('');
  readonly activoFiltro = signal<string>('todos');
  readonly formularioVisible = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly confirmarEliminarId = signal<number | null>(null);
  readonly roles: RolAdministrable[] = ['Administrador', 'Mesero', 'Cocina', 'Cliente'];

  readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.usuarios().filter((usuario) =>
      `${usuario.nombre} ${usuario.correo}`.toLocaleLowerCase().includes(texto),
    );
  });

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: [''],
    rol: ['Cliente' as RolAdministrable, Validators.required],
    telefono: ['', Validators.maxLength(25)],
    direccion: ['', Validators.maxLength(250)],
  });

  readonly adminActualId = computed(() =>
    typeof this.auth.usuario()?.id === 'number'
      ? (this.auth.usuario()?.id ?? null)
      : getTokenSubject(this.auth.token()),
  );

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.error.set('');
    this.cargando.set(true);
    const activo =
      this.activoFiltro() === 'todos'
        ? undefined
        : this.activoFiltro() === 'activos';
    this.api
      .listar({ busqueda: this.busqueda(), rol: this.rolFiltro(), activo })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (usuarios) => this.usuarios.set(usuarios),
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar los usuarios')),
      });
  }

  nuevo(): void {
    this.limpiarFormulario();
    this.form.controls.password.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(100),
    ]);
    this.form.controls.password.updateValueAndValidity();
    this.formularioVisible.set(true);
  }

  editar(usuario: UsuarioAdmin): void {
    this.error.set('');
    this.exito.set('');
    this.editandoId.set(usuario.id);
    this.form.controls.password.clearValidators();
    this.form.controls.password.updateValueAndValidity();
    this.form.setValue({
      nombre: usuario.nombre,
      correo: usuario.correo,
      password: '',
      rol: usuario.rol,
      telefono: usuario.telefono ?? '',
      direccion: usuario.direccion ?? '',
    });
    this.formularioVisible.set(true);
  }

  cancelar(): void {
    this.formularioVisible.set(false);
    this.limpiarFormulario();
  }

  guardar(): void {
    if (this.guardando() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set('');
    this.exito.set('');
    this.guardando.set(true);
    const datos = this.form.getRawValue();
    const id = this.editandoId();
    const peticion = id === null
      ? this.api.crear({
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          password: datos.password,
          rol: datos.rol,
          telefono: datos.telefono.trim() || null,
          direccion: datos.direccion.trim() || null,
        })
      : this.api.actualizar(id, {
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          rol: datos.rol,
          telefono: datos.telefono.trim() || null,
          direccion: datos.direccion.trim() || null,
        });

    peticion
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => {
          this.exito.set(id === null ? 'Usuario creado correctamente.' : 'Usuario actualizado correctamente.');
          this.cancelar();
          this.cargar();
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'guardar el usuario')),
      });
  }

  cambiarEstado(usuario: UsuarioAdmin): void {
    if (usuario.id === this.adminActualId() && usuario.activo) {
      this.error.set('No puedes desactivar tu propia cuenta de administrador.');
      return;
    }
    if (this.procesandoId() !== null) return;

    this.error.set('');
    this.exito.set('');
    this.procesandoId.set(usuario.id);
    this.api
      .cambiarEstado(usuario.id, !usuario.activo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: (actualizado) => {
          this.usuarios.update((actuales) =>
            actuales.map((actual) => (actual.id === actualizado.id ? actualizado : actual)),
          );
          this.exito.set(actualizado.activo ? 'Usuario activado.' : 'Usuario desactivado.');
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cambiar el estado del usuario')),
      });
  }

  eliminar(usuario: UsuarioAdmin): void {
    if (usuario.id === this.adminActualId()) {
      this.error.set('No puedes eliminar tu propia cuenta.');
      return;
    }
    if (this.procesandoId() !== null) return;

    this.error.set('');
    this.exito.set('');
    this.procesandoId.set(usuario.id);
    this.api
      .eliminar(usuario.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: () => {
          this.usuarios.update((actuales) => actuales.filter((actual) => actual.id !== usuario.id));
          this.confirmarEliminarId.set(null);
          this.exito.set('Usuario eliminado.');
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'eliminar el usuario')),
      });
  }

  private limpiarFormulario(): void {
    this.editandoId.set(null);
    this.form.reset({
      nombre: '',
      correo: '',
      password: '',
      rol: 'Cliente',
      telefono: '',
      direccion: '',
    });
  }
}

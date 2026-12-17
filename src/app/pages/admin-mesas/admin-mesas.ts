import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnDestroy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { Mesa, MesaQrInfo } from '../../models/mesa';
import { mensajeDeError } from '../../services/http-error';
import { MesasApi } from '../../services/mesas-api';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-admin-mesas',
  styleUrl: './admin-mesas.css',
  templateUrl: './admin-mesas.html',
})
export class AdminMesas implements OnDestroy {
  private readonly api = inject(MesasApi);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private qrImageUrl: string | null = null;

  readonly mesas = signal<Mesa[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly guardando = signal(false);
  readonly procesandoId = signal<number | null>(null);
  readonly cargandoQrId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly busqueda = signal('');
  readonly editandoId = signal<number | null>(null);
  readonly confirmarEliminarId = signal<number | null>(null);
  readonly qrSeleccionado = signal<Mesa | null>(null);
  readonly qrInfo = signal<MesaQrInfo | null>(null);
  readonly qrUrlImagen = signal<string | null>(null);
  readonly filtradas = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.mesas().filter((mesa) => String(mesa.numero).includes(texto));
  });

  readonly form = this.fb.nonNullable.group({
    numero: [1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]],
    capacidad: [1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]],
    activa: [true],
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.error.set('');
    this.errorCarga.set('');
    this.cargando.set(true);
    this.api
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (mesas) => this.mesas.set(mesas),
        error: (error: HttpErrorResponse) => {
          const mensaje = mensajeDeError(error, 'cargar las mesas');
          this.errorCarga.set(mensaje);
          this.error.set(mensaje);
        },
      });
  }

  editar(mesa: Mesa): void {
    this.error.set('');
    this.exito.set('');
    this.editandoId.set(mesa.id);
    this.form.setValue({
      numero: mesa.numero,
      capacidad: mesa.capacidad,
      activa: mesa.activa,
    });
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.limpiarFormulario();
  }

  buscarPorNumero(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  guardar(): void {
    if (this.guardando() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set('');
    this.exito.set('');
    this.guardando.set(true);
    const mesaId = this.editandoId();
    const solicitud =
      mesaId === null
        ? this.api.crear(this.form.getRawValue())
        : this.api.actualizar(mesaId, this.form.getRawValue());

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (mesa) => {
          this.editandoId.set(null);
          this.limpiarFormulario();
          this.exito.set(
            mesaId === null
              ? `Mesa ${mesa.numero} creada correctamente.`
              : `Mesa ${mesa.numero} actualizada correctamente.`,
          );
          this.cargar();
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'guardar la mesa')),
      });
  }

  cambiarEstado(mesa: Mesa): void {
    this.error.set('');
    this.exito.set('');
    this.procesandoId.set(mesa.id);
    this.api
      .cambiarEstado(mesa.id, !mesa.activa)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: () => {
          this.mesas.update((mesas) =>
            mesas.map((actual) =>
              actual.id === mesa.id ? { ...actual, activa: !mesa.activa } : actual,
            ),
          );
          this.exito.set(`Mesa ${mesa.numero} ${mesa.activa ? 'desactivada' : 'activada'}.`);
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cambiar el estado de la mesa')),
      });
  }

  eliminar(mesa: Mesa): void {
    this.error.set('');
    this.exito.set('');
    this.procesandoId.set(mesa.id);
    this.api
      .eliminar(mesa.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: () => {
          this.mesas.update((mesas) => mesas.filter((actual) => actual.id !== mesa.id));
          this.confirmarEliminarId.set(null);
          this.exito.set(`Mesa ${mesa.numero} eliminada.`);
          if (this.qrSeleccionado()?.id === mesa.id) {
            this.cerrarQr();
          }
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'eliminar la mesa')),
      });
  }

  verQr(mesa: Mesa): void {
    this.error.set('');
    this.exito.set('');
    this.cargandoQrId.set(mesa.id);
    forkJoin({
      info: this.api.obtenerInfoQr(mesa.id),
      png: this.api.obtenerQr(mesa.id),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoQrId.set(null)),
      )
      .subscribe({
        next: ({ info, png }) => {
          this.liberarQrImagen();
          this.qrImageUrl = URL.createObjectURL(png);
          this.qrUrlImagen.set(this.qrImageUrl);
          this.qrInfo.set(info);
          this.qrSeleccionado.set(mesa);
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(mensajeDeError(error, 'cargar el código QR')),
      });
  }

  imprimirQr(): void {
    if (!this.qrSeleccionado() || !this.qrUrlImagen() || typeof document === 'undefined') {
      return;
    }

    document.body.classList.add('imprimir-qr');
    window.addEventListener('afterprint', () => document.body.classList.remove('imprimir-qr'), {
      once: true,
    });
    window.print();
  }

  cerrarQr(): void {
    this.qrSeleccionado.set(null);
    this.qrInfo.set(null);
    this.qrUrlImagen.set(null);
    this.liberarQrImagen();
  }

  ngOnDestroy(): void {
    this.liberarQrImagen();
    if (typeof document !== 'undefined') {
      document.body.classList.remove('imprimir-qr');
    }
  }

  private limpiarFormulario(): void {
    this.form.reset({ numero: 1, capacidad: 1, activa: true });
  }

  private liberarQrImagen(): void {
    if (this.qrImageUrl) {
      URL.revokeObjectURL(this.qrImageUrl);
      this.qrImageUrl = null;
    }
  }
}

// Herramientas de Angular para formato de moneda, manejo de errores HTTP,
// reactividad con signals, formularios y navegación entre rutas.
//equivalente al PlatoLista del profesor

import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Plato } from '../../models/plato';
import { MenuApi } from '../../services/menu-api';
import { mensajeDeError } from '../../services/http-error';

// Configuración del componente de administración de platos (plantilla, estilos e imports).
@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink],
  selector: 'app-admin-platos',
  styleUrl: './admin-platos.css',
  templateUrl: './admin-platos.html',
})
export class AdminPlatos {
  // Inyecta el servicio que se comunica con los endpoints de platos en la API.
  private readonly menuApi = inject(MenuApi);

  // Lista completa de platos obtenidos desde el backend.
  readonly platos = signal<Plato[]>([]);

  // Texto que el usuario escribe en el buscador para filtrar por nombre.
  readonly busqueda = signal('');

  // Categoría elegida en el selector para filtrar platos.
  readonly categoria = signal('');

  // Lista derivada que extrae las categorías únicas de los platos cargados y las ordena alfabéticamente.
  readonly categorias = computed(() =>
    [...new Set(this.platos().map((plato) => plato.categoria))].sort((a, b) => a.localeCompare(b)),
  );

  // Lista derivada que se recalcula sola cuando cambia la lista, el texto buscado o la categoría.
  readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const categoriaSeleccionada = this.categoria();

    return this.platos().filter(
      (plato) =>
        plato.nombre.toLocaleLowerCase().includes(texto) &&
        (!categoriaSeleccionada || plato.categoria === categoriaSeleccionada),
    );
  });

  // Indica si se está esperando la respuesta del servidor al cargar la lista.
  readonly cargando = signal(false);

  // Guarda el ID del plato al que se le hizo clic en "Eliminar" para mostrar la pregunta "¿Eliminar? Sí / No".
  readonly confirmarId = signal<number | null>(null);

  // Guarda el ID del plato que se está borrando en este instante para deshabilitar los botones y evitar doble clic.
  readonly eliminandoId = signal<number | null>(null);

  // Mensaje de error amigable que se muestra en pantalla si falla una petición.
  readonly error = signal('');

  // Al iniciar el componente, pide inmediatamente la lista de platos al backend.
  constructor() {
    this.cargarPlatos();
  }

  // Consulta todos los platos en la API y actualiza la signal platos.
  cargarPlatos(): void {
    this.error.set('');
    this.cargando.set(true);
    this.menuApi
      .listar()
      // Apaga el indicador de carga sin importar si la petición tuvo éxito o falló.
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (platos) => this.platos.set(platos),
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'cargar los platos'));
        },
      });
  }

  // Envía la orden de borrado a la API y quita el plato de la lista en memoria sin volver a consultar el servidor.
  eliminar(plato: Plato): void {
    // Evita lanzar otra eliminación si ya hay una en curso.
    if (this.eliminandoId() !== null) {
      return;
    }

    this.error.set('');
    this.eliminandoId.set(plato.id);
    this.menuApi
      .eliminar(plato.id)
      // Libera el estado de eliminación cuando termina la petición.
      .pipe(finalize(() => this.eliminandoId.set(null)))
      .subscribe({
        next: () => {
          // Actualiza la signal filtrando el plato eliminado sin recargar toda la tabla desde la API.
          this.platos.update((lista) => lista.filter((p) => p.id !== plato.id));
          this.confirmarId.set(null);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(mensajeDeError(error, 'eliminar el plato'));
          this.confirmarId.set(null);
        },
      });
  }
}

import { Injectable, computed, effect, signal } from '@angular/core';
import { ItemCarrito } from '../models/carrito';
import { Plato } from '../models/plato';

@Injectable({ providedIn: 'root' })
export class Carrito {
  // Lo que hay en el carrito. Arranca con lo guardado en el navegador.
  readonly items = signal<ItemCarrito[]>(this.leerStorage());
  readonly mesa = signal<number | null>(this.leerMesa());

  // Se recalculan solos cuando cambia items.
  readonly cantidad = computed(() => this.items().reduce((suma, i) => suma + i.cantidad, 0));
  readonly total = computed(() =>
    this.items().reduce((suma, i) => suma + i.plato.precio * i.cantidad, 0),
  );

  constructor() {
    // Cada vez que cambia items, se guarda: si recargas la página, el carrito sigue ahí.
    effect(() => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('carrito', JSON.stringify(this.items()));
      }
    });
  }

  agregar(plato: Plato, cantidad = 1): void {
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new RangeError('La cantidad debe ser un entero mayor que cero.');
    }

    this.items.update((lista) => {
      const yaEsta = lista.find((i) => i.plato.id === plato.id);
      return yaEsta
        ? lista.map((i) =>
            i.plato.id === plato.id ? { ...i, cantidad: i.cantidad + cantidad } : i,
          )
        : [...lista, { plato, cantidad }];
    });
  }

  // delta = +1 o -1. Si llega a 0, la fila desaparece.
  cambiar(id: number, delta: number): void {
    this.items.update((lista) =>
      lista
        .map((i) => (i.plato.id === id ? { ...i, cantidad: i.cantidad + delta } : i))
        .filter((i) => i.cantidad > 0),
    );
  }

  quitar(id: number): void {
    this.items.update((lista) => lista.filter((i) => i.plato.id !== id));
  }

  vaciar(): void {
    this.items.set([]);
  }

  ponerMesa(numero: number): void {
    this.mesa.set(numero);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('mesa', String(numero));
    }
  }

  limpiarMesa(): void {
    this.mesa.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('mesa');
    }
  }

  private leerStorage(): ItemCarrito[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    try {
      const almacenado: unknown = JSON.parse(localStorage.getItem('carrito') ?? '[]');
      return Array.isArray(almacenado)
        ? almacenado.filter((item): item is ItemCarrito => this.esItemCarrito(item))
        : [];
    } catch {
      return [];
    }
  }

  private leerMesa(): number | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const mesa = Number(localStorage.getItem('mesa'));
      return Number.isInteger(mesa) && mesa > 0 ? mesa : null;
    } catch {
      return null;
    }
  }

  private esItemCarrito(valor: unknown): valor is ItemCarrito {
    if (
      typeof valor !== 'object' ||
      valor === null ||
      !('plato' in valor) ||
      !('cantidad' in valor)
    ) {
      return false;
    }

    const plato = valor.plato;
    const cantidad = valor.cantidad;
    return (
      typeof cantidad === 'number' &&
      Number.isInteger(cantidad) &&
      cantidad > 0 &&
      typeof plato === 'object' &&
      plato !== null &&
      'id' in plato &&
      Number.isInteger(plato.id) &&
      'nombre' in plato &&
      typeof plato.nombre === 'string' &&
      'descripcion' in plato &&
      typeof plato.descripcion === 'string' &&
      'precio' in plato &&
      typeof plato.precio === 'number' &&
      Number.isFinite(plato.precio) &&
      'categoriaId' in plato &&
      Number.isInteger(plato.categoriaId) &&
      'categoria' in plato &&
      typeof plato.categoria === 'string' &&
      'disponible' in plato &&
      typeof plato.disponible === 'boolean'
    );
  }
}

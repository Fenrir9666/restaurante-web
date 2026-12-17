import { Injectable, computed, effect, signal } from '@angular/core';
import { ItemCarrito } from '../models/carrito';
import { MesaQrContext, MesaQrPublica } from '../models/mesa';
import { Plato } from '../models/plato';

@Injectable({ providedIn: 'root' })
export class Carrito {
  private readonly claveGuest = 'carrito_guest';
  private readonly claveMesaQr = 'mesa_qr';
  private usuarioActivo: number | null = null;
  readonly items = signal<ItemCarrito[]>(this.leerGuestStorage());
  readonly mesa = signal<number | null>(this.leerMesa());
  readonly mesaQr = signal<MesaQrContext | null>(this.leerMesaQr());

  // Se recalculan solos cuando cambia items.
  readonly cantidad = computed(() => this.items().reduce((suma, i) => suma + i.cantidad, 0));
  readonly total = computed(() =>
    this.items().reduce((suma, i) => suma + i.plato.precio * i.cantidad, 0),
  );

  constructor() {
    // Cada vez que cambia items, se guarda: si recargas la página, el carrito sigue ahí.
    effect(() => {
      if (typeof localStorage !== 'undefined') {
        this.persistirItems();
      }
    });
  }

  activarUsuario(usuarioId: number | null): void {
    if (typeof localStorage === 'undefined') {
      this.usuarioActivo = usuarioId;
      return;
    }

    if (usuarioId === null) {
      this.usuarioActivo = null;
      this.items.set(this.leerGuestStorage());
      return;
    }

    if (this.usuarioActivo === usuarioId) {
      return;
    }

    const invitado = this.usuarioActivo === null ? this.items() : this.leerGuestStorage();
    const guardadoUsuario = this.leerStorage(this.claveUsuario(usuarioId));
    const combinado = this.combinarItems(guardadoUsuario, invitado);

    this.usuarioActivo = usuarioId;
    localStorage.setItem(this.claveUsuario(usuarioId), JSON.stringify(combinado));
    localStorage.removeItem(this.claveGuest);
    localStorage.removeItem('carrito');
    this.items.set(combinado);
  }

  limpiarSesion(): void {
    if (typeof localStorage === 'undefined') {
      this.usuarioActivo = null;
      this.items.set([]);
      this.mesa.set(null);
      this.mesaQr.set(null);
      return;
    }

    if (this.usuarioActivo !== null) {
      localStorage.removeItem(this.claveUsuario(this.usuarioActivo));
    }
    this.usuarioActivo = null;
    localStorage.removeItem(this.claveGuest);
    localStorage.removeItem('carrito');
    localStorage.removeItem('mesa');
    localStorage.removeItem(this.claveMesaQr);
    this.items.set([]);
    this.mesa.set(null);
    this.mesaQr.set(null);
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
    this.mesaQr.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('mesa', String(numero));
      localStorage.removeItem(this.claveMesaQr);
    }
  }

  limpiarMesa(): void {
    this.mesa.set(null);
    this.mesaQr.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('mesa');
      localStorage.removeItem(this.claveMesaQr);
    }
  }

  ponerMesaQr(tokenQr: string, mesa: MesaQrPublica): void {
    const contexto: MesaQrContext = { ...mesa, tokenQr };
    this.mesa.set(null);
    this.mesaQr.set(contexto);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('mesa');
      localStorage.setItem(this.claveMesaQr, JSON.stringify(contexto));
    }
  }

  limpiarMesaQr(): void {
    this.mesaQr.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(this.claveMesaQr);
    }
  }

  private claveUsuario(usuarioId: number): string {
    return `carrito_usuario_${usuarioId}`;
  }

  private leerGuestStorage(): ItemCarrito[] {
    const actual = this.leerStorage(this.claveGuest);
    if (actual.length > 0) {
      return actual;
    }

    const legado = this.leerStorage('carrito');
    if (legado.length > 0) {
      localStorage.setItem(this.claveGuest, JSON.stringify(legado));
      localStorage.removeItem('carrito');
    }
    return legado;
  }

  private leerStorage(clave: string): ItemCarrito[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    try {
      const almacenado: unknown = JSON.parse(localStorage.getItem(clave) ?? '[]');
      return Array.isArray(almacenado)
        ? almacenado.filter((item): item is ItemCarrito => this.esItemCarrito(item))
        : [];
    } catch {
      return [];
    }
  }

  private persistirItems(): void {
    const clave =
      this.usuarioActivo === null ? this.claveGuest : this.claveUsuario(this.usuarioActivo);
    if (this.items().length === 0) {
      localStorage.removeItem(clave);
      localStorage.removeItem('carrito');
      return;
    }
    localStorage.setItem(clave, JSON.stringify(this.items()));
  }

  private combinarItems(...grupos: ItemCarrito[][]): ItemCarrito[] {
    const combinados = new Map<number, ItemCarrito>();
    for (const grupo of grupos) {
      for (const item of grupo) {
        const existente = combinados.get(item.plato.id);
        combinados.set(
          item.plato.id,
          existente ? { ...existente, cantidad: existente.cantidad + item.cantidad } : { ...item },
        );
      }
    }
    return [...combinados.values()];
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

  private leerMesaQr(): MesaQrContext | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const almacenado: unknown = JSON.parse(localStorage.getItem(this.claveMesaQr) ?? 'null');
      return this.esMesaQrContext(almacenado) ? almacenado : null;
    } catch {
      return null;
    }
  }

  private esMesaQrContext(valor: unknown): valor is MesaQrContext {
    if (typeof valor !== 'object' || valor === null) {
      return false;
    }

    return (
      'tokenQr' in valor &&
      typeof valor.tokenQr === 'string' &&
      valor.tokenQr.length > 0 &&
      'mesaId' in valor &&
      Number.isSafeInteger(valor.mesaId) &&
      typeof valor.mesaId === 'number' &&
      valor.mesaId > 0 &&
      'numeroMesa' in valor &&
      Number.isSafeInteger(valor.numeroMesa) &&
      typeof valor.numeroMesa === 'number' &&
      valor.numeroMesa > 0 &&
      'capacidad' in valor &&
      Number.isSafeInteger(valor.capacidad) &&
      typeof valor.capacidad === 'number' &&
      valor.capacidad > 0
    );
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

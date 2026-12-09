import { Plato } from './plato';

// Una línea del carrito: qué plato y cuántas unidades.
export interface ItemCarrito {
  plato: Plato;
  cantidad: number;
}

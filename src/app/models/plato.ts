export interface Plato {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  categoriaId: number;
  categoria: string;
  disponible: boolean;
}

export type PlatoGuardar = Pick<
  Plato,
  'nombre' | 'descripcion' | 'precio' | 'categoriaId'
> &
  Partial<Pick<Plato, 'disponible'>>;
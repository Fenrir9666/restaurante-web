export interface Plato {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  categoriaId: number;
  categoria: string;
  disponible: boolean;
  imagenUrl?: string | null;
}

export type PlatoGuardar = Pick<
  Plato,
  'nombre' | 'descripcion' | 'precio' | 'categoriaId'
> &
  Partial<Pick<Plato, 'imagenUrl'>> &
  Partial<Pick<Plato, 'disponible'>>;
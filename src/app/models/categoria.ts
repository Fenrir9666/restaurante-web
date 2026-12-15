export interface Categoria {
  id: number;
  nombre: string;
}

export type CategoriaGuardar = Pick<Categoria, 'nombre'>;
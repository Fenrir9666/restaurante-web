export type RolAdministrable = 'Administrador' | 'Mesero' | 'Cocina' | 'Cliente';

export interface UsuarioAdmin {
  id: number;
  nombre: string;
  correo: string;
  rol: RolAdministrable;
  telefono: string | null;
  direccion: string | null;
  activo: boolean;
}

export interface UsuarioGuardar {
  nombre: string;
  correo: string;
  password?: string;
  rol: RolAdministrable;
  telefono?: string | null;
  direccion?: string | null;
}

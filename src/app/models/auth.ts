export type Rol = 'Administrador' | 'Mesero' | 'Cocina';

export interface LoginCredenciales {
  correo: string;
  password: string;
}

export interface Usuario {
  id?: number;
  nombre?: string;
  correo?: string;
  rol?: Rol | Rol[];
  roles?: Rol[];
  [propiedad: string]: unknown;
}

export interface LoginRespuesta {
  token: string | null;
  expira: string | null;
  usuario: Usuario | null;
}

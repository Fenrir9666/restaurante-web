export type Rol = 'Administrador' | 'Mesero' | 'Cocina' | 'Cliente';

export interface LoginCredenciales {
  correo: string;
  password: string;
}

export interface Usuario {
  id?: number;
  nombre?: string;
  correo?: string;
  telefono?: string | null;
  direccion?: string | null;
  rol?: Rol | Rol[];
  roles?: Rol[];
  [propiedad: string]: unknown;
}

export interface RegistroClienteRequest {
  nombre: string;
  correo: string;
  password: string;
  telefono: string;
  direccion: string;
}

export interface ActualizarPerfilRequest {
  nombre: string;
  telefono: string;
  direccion: string;
}

export interface LoginRespuesta {
  token: string | null;
  expira: string | null;
  usuario: Usuario | null;
}

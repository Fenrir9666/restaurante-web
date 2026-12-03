export interface Usuario {
  id?: number;
  nombre?: string;
  correo?: string;
  rol?: string | string[];
  roles?: string[];
  [propiedad: string]: unknown;
}

export interface LoginRespuesta {
  token: string | null;
  expira: string | null;
  usuario: Usuario | null;
}

export interface Mesa {
  id: number;
  numero: number;
  capacidad: number;
  activa: boolean;
  tokenQr: string;
}

export interface CrearMesa {
  numero: number;
  capacidad: number;
  activa: boolean;
}

export interface MesaQrInfo {
  mesaId: number;
  numeroMesa: number;
  activa: boolean;
  tokenQr: string;
  url: string;
}

export interface MesaQrPublica {
  mesaId: number;
  numeroMesa: number;
  capacidad: number;
}

export interface MesaQrContext extends MesaQrPublica {
  tokenQr: string;
}

export interface PlatoVendido {
  plato: string;
  cantidad: number;
  total: number;
}

export interface EstadoConteo {
  estado: string;
  cantidad: number;
}

export interface ReporteDia {
  fecha: string;
  totalPedidos: number;
  totalVendido: number;
  ticketPromedio: number;
  topPlatos: PlatoVendido[];
  porEstado: EstadoConteo[];
}

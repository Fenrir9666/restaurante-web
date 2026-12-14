export const ESTADOS_PEDIDO = [
  'Pendiente',
  'EnPreparacion',
  'Listo',
  'Entregado',
  'Pagado',
  'Cancelado',
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number] | 'Confirmado';
export type TipoPedido = 'Domicilio' | 'ParaLlevar';
export type TipoPedidoRespuesta = TipoPedido | 'Local';
export const ESTADOS_TABLERO = [
  'Pendiente',
  'Confirmado',
  'EnPreparacion',
  'Listo',
  'Entregado',
] as const;
export type EstadoTablero = (typeof ESTADOS_TABLERO)[number];

export interface ItemPedidoCrear {
  platoId: number;
  cantidad: number;
}

export interface CrearPedido {
  mesaId: number;
  items: ItemPedidoCrear[];
}

export interface CrearPedidoCliente {
  tipoPedido: TipoPedido | 'Local';
  mesaId?: number | null;
  telefonoContacto?: string;
  direccionEntrega?: string | null;
  notas: string | null;
  items: ItemPedidoCrear[];
}

export interface CambiarEstadoPedidoDto {
  estado: EstadoPedido;
}

export interface DetallePedido {
  id: number;
  platoId: number;
  plato: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PedidoRespuesta {
  id: number;
  mesaId: number | null;
  mesaNumero: number | null;
  usuarioId: number | null;
  tipoPedido: TipoPedidoRespuesta | null;
  clienteNombre: string | null;
  telefonoContacto: string | null;
  direccionEntrega: string | null;
  notas: string | null;
  fecha: string;
  estado: EstadoPedido;
  total: number;
  detalles: DetallePedido[];
}

export function modalidadPedido(
  pedido: Pick<PedidoRespuesta, 'mesaNumero' | 'tipoPedido'>,
): string {
  if (pedido.mesaNumero !== null) {
    return `Mesa ${pedido.mesaNumero}`;
  }
  if (pedido.tipoPedido === 'Domicilio') {
    return 'Domicilio';
  }
  if (pedido.tipoPedido === 'ParaLlevar') {
    return 'Para llevar';
  }
  return 'Local';
}

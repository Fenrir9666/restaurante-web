export const ESTADOS_PEDIDO = [
  'Pendiente',
  'EnPreparacion',
  'Listo',
  'Entregado',
  'Pagado',
  'Cancelado',
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export interface ItemPedidoCrear {
  platoId: number;
  cantidad: number;
}

export interface CrearPedido {
  mesaId: number;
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
  mesaId: number;
  mesaNumero: number | null;
  usuarioId: number | null;
  fecha: string;
  estado: EstadoPedido;
  total: number;
  detalles: DetallePedido[];
}

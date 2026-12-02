const ETIQUETAS_PEDIDO = {
  pendiente: "Pendiente",
  procesada: "Procesada",
  en_envio: "En envío",
  entregada: "Entregada",
  cancelada: "Cancelada",
};

const ETIQUETAS_TICKET = {
  abierto: "Abierto",
  en_proceso: "En proceso",
  respondido: "Respondido",
  cerrado: "Cerrado",
};

export function EstadoPedido({ estado }) {
  return <span className={`mc-badge mc-badge--${estado}`}>{ETIQUETAS_PEDIDO[estado] || estado}</span>;
}

export function EstadoTicket({ estado }) {
  return <span className={`mc-badge mc-badge--${estado}`}>{ETIQUETAS_TICKET[estado] || estado}</span>;
}
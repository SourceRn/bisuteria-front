import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const DIAS_NUEVO = 30;

// Unico lugar donde se traduce lo que manda la API a lo que usan los componentes.
// precio = lo que se cobra (con promocion vigente); precio_lista = el precio sin descuento.
export function normalizarProducto(p) {
  const dias = (Date.now() - new Date(p.fecha_registro).getTime()) / 86400000;
  return {
    ...p,
    precio_lista: p.precio_venta,
    precio: p.precio_promocional ?? p.precio_venta,
    imagen: p.imagen_url,
    piedra: p.categoria,
    nuevo: dias <= DIAS_NUEVO,
  };
}

async function errorDe(res, porDefecto) {
  const err = await res.json().catch(() => ({}));
  return new Error(err.error || porDefecto);
}

export async function getCatalogo() {
  const res = await fetch(`${API_URL}/productos/catalogo`);
  if (!res.ok) throw await errorDe(res, "No se pudo cargar el catálogo");
  const data = await res.json();
  return data.map(normalizarProducto);
}

export async function verificarStock(items) {
  const res = await fetch(`${API_URL}/productos/verificar-stock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) throw await errorDe(res, "No se pudo verificar el stock disponible");
  return res.json();
}

// Subtotal, descuento, IVA y total calculados por el servidor
export async function cotizarCarrito(items) {
  const res = await fetch(`${API_URL}/ordenes/cotizar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) throw await errorDe(res, "No se pudo calcular el total");
  return res.json();
}

// Con sesion, el cliente sale del token; sin sesion (invitado) se manda su cliente_id.
export async function procesarOrdenPublica({ cliente_id, items, metodo_pago, direccion_envio, clave_idempotencia }) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`${API_URL}/ordenes/procesar-publica`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      ...(cliente_id ? { cliente_id } : {}),
      items,
      metodo_pago,
      direccion_envio,
      clave_idempotencia,
    }),
  });
  if (!res.ok) throw await errorDe(res, "No se pudo procesar tu pedido");
  return res.json();
}
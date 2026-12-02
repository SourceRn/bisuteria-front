import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function obtenerOCrearCliente({ nombre, correo, telefono }) {
  const res = await fetch(`${API_URL}/clientes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre, correo, telefono }),
  });

  if (res.status === 201) {
    const cliente = await res.json();
    return cliente.id;
  }

  if (res.status === 409) {
    const verificarRes = await fetch(`${API_URL}/clientes/existe?correo=${encodeURIComponent(correo)}`);
    if (!verificarRes.ok) throw new Error("No se pudo verificar el cliente existente");

    const resultado = await verificarRes.json();
    if (!resultado.existe) throw new Error("No se encontró el cliente existente");

    return resultado.id;
  }

  const data = await res.json().catch(() => ({}));
  throw new Error(data.error || "No se pudo crear el cliente");
}

// Registra una interaccion (en este caso, un pedido) para un cliente ya existente.
export async function crearInteraccion({ cliente_id, tipo, descripcion }) {
  const res = await fetch(`${API_URL}/interacciones`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cliente_id, tipo, descripcion }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "No se pudo registrar el pedido");
  }

  return res.json();
}

// ==========================
// Cuentas de cliente
// ==========================

export async function iniciarSesionCliente(correo, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password });
  if (error) throw new Error(traducirErrorAuth(error.message));
}

export async function registrarCliente(correo, password) {
  const { data, error } = await supabase.auth.signUp({ email: correo, password });
  if (error) throw new Error(traducirErrorAuth(error.message));
  return data;
}

export async function cerrarSesionCliente() {
  await supabase.auth.signOut();
}

export async function vincularCuenta({ nombre, telefono }) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`${API_URL}/clientes/vincular-cuenta`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ nombre, telefono }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "No se pudo vincular la cuenta");
  }
  return res.json();
}

export async function getMiPerfilCliente() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;

  const res = await fetch(`${API_URL}/clientes/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function getMisPedidos() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`${API_URL}/clientes/me/pedidos`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "No se pudieron cargar tus pedidos");
  }
  return res.json();
}

// ===== Peticiones autenticadas del cliente (Dia 3; el Dia 4 agrega mas) =====
async function solicitudCliente(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const getMisDirecciones = () => solicitudCliente("/clientes/me/direcciones");
export const crearMiDireccion = (datos) =>
  solicitudCliente("/clientes/me/direcciones", { method: "POST", body: JSON.stringify(datos) });
export const getMiMonedero = () => solicitudCliente("/monedero/me");

// ===== Errores de autenticacion en español =====
const ERRORES_AUTH = [
  ["Invalid login credentials", "Correo o contraseña incorrectos"],
  ["User already registered", "Ya existe una cuenta con ese correo. Inicia sesión."],
  ["Password should be at least", "La contraseña debe tener al menos 6 caracteres"],
  ["New password should be different", "La nueva contraseña debe ser distinta a la anterior"],
  ["email rate limit exceeded", "Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo."],
  ["For security purposes", "Por seguridad, espera unos segundos antes de volver a intentarlo."],
  ["Email not confirmed", "Tu correo todavía no está confirmado."],
];

export function traducirErrorAuth(mensaje = "") {
  const encontrado = ERRORES_AUTH.find(([original]) => mensaje.toLowerCase().includes(original.toLowerCase()));
  return encontrado ? encontrado[1] : mensaje;
}

// ===== Recuperar contraseña =====
export async function solicitarRecuperacion(correo) {
  const { error } = await supabase.auth.resetPasswordForEmail(correo, {
    redirectTo: `${window.location.origin}/restablecer`,
  });
  if (error) throw new Error(traducirErrorAuth(error.message));
}

export async function cambiarContrasena(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(traducirErrorAuth(error.message));
}

// ===== Cuenta del cliente (Dia 4) =====
export const actualizarMiPerfil = (datos) =>
  solicitudCliente("/clientes/me", { method: "PUT", body: JSON.stringify(datos) });

export const actualizarMiDireccion = (id, datos) =>
  solicitudCliente(`/clientes/me/direcciones/${id}`, { method: "PUT", body: JSON.stringify(datos) });
export const eliminarMiDireccion = (id) =>
  solicitudCliente(`/clientes/me/direcciones/${id}`, { method: "DELETE" });

export const getMisOrdenes = () => solicitudCliente("/clientes/me/ordenes");
export const getMiOrden = (id) => solicitudCliente(`/clientes/me/ordenes/${id}`);

export const recargarMiMonedero = (monto, metodo) =>
  solicitudCliente("/monedero/recargar", { method: "POST", body: JSON.stringify({ monto, metodo }) });

export const getMisTickets = () => solicitudCliente("/clientes/me/tickets");
export const crearMiTicket = (datos) =>
  solicitudCliente("/clientes/me/tickets", { method: "POST", body: JSON.stringify(datos) });
export const getMiTicket = (id) => solicitudCliente(`/clientes/me/tickets/${id}`);
export const responderMiTicket = (id, mensaje) =>
  solicitudCliente(`/clientes/me/tickets/${id}/mensajes`, { method: "POST", body: JSON.stringify({ mensaje }) });
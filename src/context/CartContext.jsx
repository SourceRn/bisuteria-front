import { createContext, useContext, useState, useMemo, useEffect, useRef } from "react";
import { useClienteAuth } from "./ClienteAuthContext";
import { getCatalogo } from "../services/catalogo";
import { loadGuest, saveGuest, clearGuest, loadAccount, saveAccount } from "../utils/scopedStorage";

const CART_NAME = "cart";
const CartContext = createContext(null);

function serializeItems(items) {
  return items.map((i) => ({ product: i.product, cantidad: i.cantidad }));
}

function deserializeItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r) => r.product && r.product.id);
}

// Union de dos carritos: si el mismo producto esta en ambos, se suman cantidades.
function mergeItems(a, b) {
  const map = new Map();
  [...a, ...b].forEach(({ product, cantidad }) => {
    const previo = map.get(product.id);
    map.set(product.id, { product, cantidad: (previo?.cantidad || 0) + cantidad });
  });
  return Array.from(map.values());
}

export function CartProvider({ children }) {
  const { session, perfil, cargando: cargandoAuth } = useClienteAuth();
  const [items, setItems] = useState([]);
  const [catalogoActual, setCatalogoActual] = useState(null); // null = aun no cargado (o fallo la carga)
  const [listo, setListo] = useState(false);
  const scopeRef = useRef({ tipo: "guest" });

  // Si la carga falla NO se toca el carrito: un catalogo "vacio" por un error de red lo borraria todo.
  useEffect(() => {
    getCatalogo()
      .then(setCatalogoActual)
      .catch(() => {});
  }, []);

  // Carga inicial y fusion al iniciar/cerrar sesion
  useEffect(() => {
    if (cargandoAuth) return;
    if (session && !perfil) return;

    if (session && perfil) {
      const cuentaGuardada = deserializeItems(loadAccount(CART_NAME, perfil.id, []));
      const invitadoGuardado = deserializeItems(loadGuest(CART_NAME, []));

      let fusionado = cuentaGuardada;
      if (invitadoGuardado.length > 0) {
        fusionado = mergeItems(cuentaGuardada, invitadoGuardado);
        saveAccount(CART_NAME, perfil.id, serializeItems(fusionado));
        clearGuest(CART_NAME);
      }

      scopeRef.current = { tipo: "cuenta", clienteId: perfil.id };
      setItems(fusionado);
    } else {
      scopeRef.current = { tipo: "guest" };
      setItems(deserializeItems(loadGuest(CART_NAME, [])));
    }
    setListo(true);
  }, [session, perfil, cargandoAuth]);

  // Persiste cada cambio en la clave activa (invitado o cuenta)
  useEffect(() => {
    if (!listo) return;
    const scope = scopeRef.current;
    if (scope.tipo === "cuenta") {
      saveAccount(CART_NAME, scope.clienteId, serializeItems(items));
    } else {
      saveGuest(CART_NAME, serializeItems(items));
    }
  }, [items, listo]);

  // Sincroniza el carrito con el catalogo real: quita lo que ya no existe, actualiza precio,
  // promocion, imagen y stock, y recorta la cantidad si el stock bajo.
  useEffect(() => {
    if (!catalogoActual || !listo) return;

    setItems((prev) => {
      let cambio = false;
      const actualizados = prev
        .map((item) => {
          const real = catalogoActual.find((p) => p.id === item.product.id);
          if (!real) {
            cambio = true;
            return null;
          }
          const cantidad = Math.min(item.cantidad, real.stock_actual);
          const distinto =
            real.precio !== item.product.precio ||
            real.precio_lista !== item.product.precio_lista ||
            real.stock_actual !== item.product.stock_actual ||
            real.imagen !== item.product.imagen ||
            real.nombre !== item.product.nombre ||
            cantidad !== item.cantidad;
          if (distinto) {
            cambio = true;
            return { product: real, cantidad };
          }
          return item;
        })
        .filter(Boolean);

      return cambio ? actualizados : prev;
    });
  }, [catalogoActual, listo]);

  function agregarProducto(product, cantidad = 1) {
    setItems((prev) => {
      const existe = prev.find((i) => i.product.id === product.id);
      const maxDisponible = product.stock_actual ?? Infinity;

      if (existe) {
        const nuevaCantidad = Math.min(existe.cantidad + cantidad, maxDisponible);
        return prev.map((i) => (i.product.id === product.id ? { ...i, cantidad: nuevaCantidad } : i));
      }
      return [...prev, { product, cantidad: Math.min(cantidad, maxDisponible) }];
    });
  }

  function quitarProducto(productId) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function actualizarCantidad(productId, cantidad) {
    if (cantidad <= 0) {
      quitarProducto(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.product.id !== productId) return i;
        const maxDisponible = i.product.stock_actual ?? Infinity;
        return { ...i, cantidad: Math.min(cantidad, maxDisponible) };
      })
    );
  }

  function vaciarCarrito() {
    setItems([]);
  }

  const totalItems = useMemo(() => items.reduce((acc, i) => acc + i.cantidad, 0), [items]);
  const subtotal = useMemo(() => items.reduce((acc, i) => acc + i.product.precio * i.cantidad, 0), [items]);

  const value = {
    items,
    agregarProducto,
    quitarProducto,
    actualizarCantidad,
    vaciarCarrito,
    totalItems,
    subtotal,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
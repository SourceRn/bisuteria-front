import { useEffect, useState } from "react";
import { cotizarCarrito } from "../services/catalogo";

// Pide al servidor cuanto cuesta el carrito (promociones + IVA). Es la unica fuente de verdad del total.
export default function useCotizacion(items) {
  const [cotizacion, setCotizacion] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // Cambia solo si cambian productos o cantidades
  const clave = items.map((i) => `${i.product.id}:${i.cantidad}`).sort().join("|");

  useEffect(() => {
    if (items.length === 0) {
      setCotizacion(null);
      setError(null);
      return;
    }

    let vigente = true;
    setCargando(true);

    const espera = setTimeout(() => {
      cotizarCarrito(items.map((i) => ({ producto_id: i.product.id, cantidad: i.cantidad })))
        .then((c) => {
          if (!vigente) return;
          setCotizacion(c);
          setError(null);
        })
        .catch((err) => vigente && setError(err.message))
        .finally(() => vigente && setCargando(false));
    }, 250);

    return () => {
      vigente = false;
      clearTimeout(espera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return { cotizacion, cargando, error };
}
import { useEffect, useRef } from "react";

// Compara dos respuestas de la API para no re-renderizar si no cambio nada
export const sinCambios = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Ejecuta `fn` cada `intervaloMs` mientras la pestaña esta visible.
// Al volver a la pestaña consulta de inmediato; nunca solapa dos consultas.
export default function useAutoRefresh(fn, intervaloMs = 4000, activo = true) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn; // siempre la version mas reciente, con los filtros actuales
  });

  useEffect(() => {
    if (!activo) return undefined;

    let id = null;
    let enCurso = false;

    const tick = async () => {
      if (enCurso || document.hidden) return;
      enCurso = true;
      try {
        await fnRef.current();
      } catch {
        /* una consulta de fondo que falla no debe molestar al usuario */
      } finally {
        enCurso = false;
      }
    };

    const iniciar = () => {
      if (id === null) id = setInterval(tick, intervaloMs);
    };
    const detener = () => {
      if (id !== null) {
        clearInterval(id);
        id = null;
      }
    };
    const alCambiarVisibilidad = () => {
      if (document.hidden) detener();
      else {
        tick();
        iniciar();
      }
    };

    iniciar();
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      detener();
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [intervaloMs, activo]);
}
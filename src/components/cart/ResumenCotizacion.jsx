import { moneda } from "../../utils/formato";
import "./ResumenCotizacion.css";

export default function ResumenCotizacion({ cotizacion, cargando, error }) {
  if (!cotizacion) {
    return (
      <p className="resumen__nota">
        {error ? `No se pudo calcular el total: ${error}` : "Calculando total..."}
      </p>
    );
  }

  return (
    <div className={`resumen ${cargando ? "is-cargando" : ""}`}>
      <div className="resumen__fila">
        <span>Subtotal</span>
        <span>{moneda(cotizacion.subtotal)}</span>
      </div>

      {cotizacion.descuento > 0 && (
        <div className="resumen__fila resumen__fila--descuento">
          <span>Descuento</span>
          <span>−{moneda(cotizacion.descuento)}</span>
        </div>
      )}

      {cotizacion.impuestos.map((i) => (
        <div key={i.id} className="resumen__fila">
          <span>{i.nombre} ({i.tasa}%)</span>
          <span>{moneda(i.monto)}</span>
        </div>
      ))}

      <div className="resumen__total">
        <span>Total</span>
        <span>{moneda(cotizacion.total)}</span>
      </div>

      {error && <p className="resumen__nota">{error}</p>}
    </div>
  );
}
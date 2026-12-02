import { useEffect, useState } from "react";
import { getMiMonedero, recargarMiMonedero } from "../../services/api";
import { moneda, fechaHora } from "../../utils/formato";
import Button from "../../components/ui/Button";

const MONTOS = [100, 200, 500, 1000];
const METODOS = [
  { id: "tarjeta", label: "Tarjeta de crédito / débito" },
  { id: "paypal", label: "PayPal" },
  { id: "transferencia", label: "Transferencia bancaria" },
];
const TIPOS = { recarga: "Recarga", pago: "Pago", reembolso: "Reembolso", ajuste: "Ajuste" };

export default function Monedero() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [montoSel, setMontoSel] = useState(200);
  const [otro, setOtro] = useState("");
  const [metodo, setMetodo] = useState("tarjeta");
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState(null);

  useEffect(() => {
    getMiMonedero()
      .then(setDatos)
      .catch((err) => setError(err.message));
  }, []);

  const monto = otro !== "" ? Number(otro) : montoSel;
  const montoValido = Number.isFinite(monto) && monto >= 10 && monto <= 10000;

  async function recargar(e) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setEnviando(true);
    try {
      const r = await recargarMiMonedero(monto, metodo);
      setDatos((prev) => ({ saldo: r.saldo, movimientos: [r.movimiento, ...(prev?.movimientos || [])] }));
      setOk(`Recarga exitosa. Tu saldo actual es ${moneda(r.saldo)}.`);
      setOtro("");
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1 className="mc-titulo">Mi monedero</h1>

      <div className="mc-card mc-saldo">
        <span className="mc-saldo__label">Saldo actual</span>
        <span className="mc-saldo__valor">{datos ? moneda(datos.saldo) : "..."}</span>
      </div>

      <form className="mc-card mc-form" onSubmit={recargar}>
        <h2 className="mc-subtitulo">Recargar saldo</h2>

        <div>
          <p className="mc-etiqueta">Monto de recarga</p>
          <div className="mc-chips">
            {MONTOS.map((m) => (
              <button
                key={m}
                type="button"
                className={`mc-chip ${otro === "" && montoSel === m ? "is-activo" : ""}`}
                onClick={() => {
                  setMontoSel(m);
                  setOtro("");
                }}
              >
                {moneda(m)}
              </button>
            ))}
          </div>
        </div>

        <label>
          Otro monto
          <input type="number" min="10" max="10000" step="0.01" placeholder="Desde $10 hasta $10,000" value={otro} onChange={(e) => setOtro(e.target.value)} />
        </label>

        <div>
          <p className="mc-etiqueta">Método de pago</p>
          <div className="mc-radios">
            {METODOS.map((m) => (
              <label key={m.id} className={`mc-radio ${metodo === m.id ? "is-activo" : ""}`}>
                <input type="radio" name="metodo" checked={metodo === m.id} onChange={() => setMetodo(m.id)} />
                {m.label}
              </label>
            ))}
          </div>
        </div>

        {error && <p className="mc-error">{error}</p>}
        {ok && <p className="mc-ok">{ok}</p>}

        <div className="mc-actions">
          <Button type="submit" variant="lavender" disabled={enviando || !montoValido}>
            {enviando ? "Recargando..." : montoValido ? `Recargar ${moneda(monto)}` : "Recargar"}
          </Button>
        </div>
        <p className="mc-nota">Las recargas son una simulación: no se realiza ningún cargo real.</p>
      </form>

      <h2 className="mc-subtitulo">Historial de movimientos</h2>
      {!datos ? (
        <p>Cargando...</p>
      ) : datos.movimientos.length === 0 ? (
        <p className="mc-nota">Todavía no tienes movimientos.</p>
      ) : (
        <div className="mc-scroll">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Movimiento</th>
                <th>Detalle</th>
                <th>Monto</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {datos.movimientos.map((m) => (
                <tr key={m.id}>
                  <td>{fechaHora(m.fecha)}</td>
                  <td>{TIPOS[m.tipo] || m.tipo}</td>
                  <td>{m.descripcion}</td>
                  <td className={m.monto > 0 ? "mc-mas" : "mc-menos"}>
                    {m.monto > 0 ? "+" : "−"}
                    {moneda(Math.abs(m.monto))}
                  </td>
                  <td>{moneda(m.saldo_resultante)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
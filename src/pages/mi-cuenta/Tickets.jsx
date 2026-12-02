import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getMisTickets, getMisOrdenes, crearMiTicket } from "../../services/api";
import { fechaCorta } from "../../utils/formato";
import { EstadoTicket } from "./Insignias";
import Button from "../../components/ui/Button";
import useAutoRefresh, { sinCambios } from "../../hooks/useAutoRefresh";

const ASUNTOS = ["Duda sobre mi pedido", "Cambio de producto", "Facturación", "Otro"];

export default function Tickets() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const ordenPrevia = searchParams.get("orden") || ""; // viene de "Necesito ayuda con este pedido"

  const [tickets, setTickets] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [mostrarForm, setMostrarForm] = useState(Boolean(ordenPrevia));
  const [form, setForm] = useState({ asunto: "Duda sobre mi pedido", otro: "", mensaje: "", orden_id: ordenPrevia });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    Promise.all([getMisTickets(), getMisOrdenes().catch(() => [])])
      .then(([t, o]) => {
        setTickets(t);
        setOrdenes(o);
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

    // El estado de tus tickets cambia cuando atencion responde
  useAutoRefresh(async () => {
    const nuevos = await getMisTickets();
    setTickets((prev) => (sinCambios(prev, nuevos) ? prev : nuevos));
  }, 8000);

  function setCampo(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    try {
      const asunto = form.asunto === "Otro" ? form.otro.trim() : form.asunto;
      const res = await crearMiTicket({ asunto, mensaje: form.mensaje, orden_id: form.orden_id || null });
      navigate(`/cuenta/tickets/${res.id}`);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="mc-cabecera">
        <h1 className="mc-titulo">Atención a clientes</h1>
        {!mostrarForm && (
          <Button variant="lavender" onClick={() => setMostrarForm(true)}>
            + Nuevo ticket
          </Button>
        )}
      </div>

      {error && <p className="mc-error">{error}</p>}

      {mostrarForm && (
        <form className="mc-card mc-form" onSubmit={enviar}>
          <h2 className="mc-subtitulo">Nuevo ticket</h2>

          <label>
            Asunto
            <select name="asunto" value={form.asunto} onChange={setCampo}>
              {ASUNTOS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </label>

          {form.asunto === "Otro" && (
            <label>
              Describe el asunto
              <input type="text" name="otro" required minLength={3} maxLength={120} value={form.otro} onChange={setCampo} />
            </label>
          )}

          <label>
            Pedido relacionado (opcional)
            <select name="orden_id" value={form.orden_id} onChange={setCampo}>
              <option value="">Ninguno</option>
              {ordenes.map((o) => (
                <option key={o.id} value={o.id}>{o.folio_texto}</option>
              ))}
            </select>
          </label>

          <label>
            Mensaje
            <textarea name="mensaje" required minLength={5} maxLength={2000} rows={4} placeholder="Escribe tu consulta..." value={form.mensaje} onChange={setCampo} />
          </label>

          <div className="mc-actions">
            <Button type="button" variant="outline" onClick={() => setMostrarForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="lavender" disabled={enviando}>
              {enviando ? "Enviando..." : "Enviar ticket"}
            </Button>
          </div>
        </form>
      )}

      <h2 className="mc-subtitulo">Mis tickets</h2>
      {cargando ? (
        <p>Cargando...</p>
      ) : tickets.length === 0 ? (
        <p className="mc-nota">Todavía no has abierto ningún ticket.</p>
      ) : (
        <div className="mc-scroll">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Asunto</th>
                <th>Actualizado</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} className="mc-row" onClick={() => navigate(`/cuenta/tickets/${t.id}`)}>
                  <td><span className="mc-link">{t.folio_texto}</span></td>
                  <td>{t.asunto}</td>
                  <td>{fechaCorta(t.actualizado)}</td>
                  <td><EstadoTicket estado={t.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
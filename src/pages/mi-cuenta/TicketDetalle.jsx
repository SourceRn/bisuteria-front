import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMiTicket, responderMiTicket } from "../../services/api";
import { fechaHora } from "../../utils/formato";
import { EstadoTicket } from "./Insignias";
import useAutoRefresh, { sinCambios } from "../../hooks/useAutoRefresh";
import Button from "../../components/ui/Button";

const INTERVALO_MS = 3000;

export default function TicketDetalle() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hayNuevos, setHayNuevos] = useState(false);

  const chatRef = useRef(null);
  const pegadoAbajo = useRef(true); // true = el usuario esta leyendo lo ultimo
  const ultimaPeticion = useRef(0);

  const cargar = useCallback(
    async (silencioso = false) => {
      const n = ++ultimaPeticion.current;
      try {
        const t = await getMiTicket(id);
        if (n !== ultimaPeticion.current) return; // ya llego una respuesta mas reciente
        setTicket((prev) => (sinCambios(prev, t) ? prev : t));
      } catch (err) {
        if (!silencioso) setError(err.message);
      } finally {
        if (!silencioso) setCargando(false);
      }
    },
    [id]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Cada 3 s mientras la pestaña esta visible
  useAutoRefresh(() => cargar(true), INTERVALO_MS, Boolean(ticket));

  const totalMensajes = ticket?.mensajes.length ?? 0;

  // Mensaje nuevo: si estabas leyendo lo ultimo baja solo; si no, avisa sin moverte
  useEffect(() => {
    const el = chatRef.current;
    if (!el || totalMensajes === 0) return;
    if (pegadoAbajo.current) {
      el.scrollTop = el.scrollHeight;
      setHayNuevos(false);
    } else {
      setHayNuevos(true);
    }
  }, [totalMensajes]);

  function alHacerScroll() {
    const el = chatRef.current;
    const alFinal = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pegadoAbajo.current = alFinal;
    if (alFinal) setHayNuevos(false);
  }

  function irAlFinal() {
    const el = chatRef.current;
    el.scrollTop = el.scrollHeight;
  }

  async function responder(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await responderMiTicket(id, mensaje);
      setMensaje("");
      pegadoAbajo.current = true; // al enviar, se baja al final
      await cargar(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) return <p>Cargando...</p>;

  if (!ticket) {
    return (
      <>
        <p className="mc-error">{error || "No encontramos ese ticket."}</p>
        <Link to="/cuenta/tickets" className="mc-link">← Volver</Link>
      </>
    );
  }

  const cerrado = ticket.estado === "cerrado";

  return (
    <>
      <Link to="/cuenta/tickets" className="mc-volver">← Atención a clientes</Link>

      <div className="mc-cabecera">
        <h1 className="mc-titulo">{ticket.folio_texto} · {ticket.asunto}</h1>
        <EstadoTicket estado={ticket.estado} />
      </div>
      {ticket.folio_orden && (
        <p className="mc-nota">
          Pedido relacionado:{" "}
          <Link to={`/cuenta/pedidos/${ticket.orden_id}`} className="mc-link">{ticket.folio_orden}</Link>
        </p>
      )}

      <div className="mc-chat-wrap">
        <div className="mc-chat" ref={chatRef} onScroll={alHacerScroll}>
          {ticket.mensajes.map((m) => (
            <div key={m.id} className={`mc-burbuja ${m.autor === "cliente" ? "mc-burbuja--yo" : ""}`}>
              <p className="mc-burbuja__autor">{m.autor === "cliente" ? "Tú" : "Atención a clientes"}</p>
              <p className="mc-burbuja__texto">{m.mensaje}</p>
              <p className="mc-burbuja__fecha">{fechaHora(m.fecha)}</p>
            </div>
          ))}
        </div>
        {hayNuevos && (
          <button className="mc-nuevos" onClick={irAlFinal}>
            Nuevos mensajes ↓
          </button>
        )}
      </div>

      {!cerrado && (
        <p className="mc-vivo">
          <span className="mc-vivo__punto" /> La conversación se actualiza automáticamente
        </p>
      )}

      {error && <p className="mc-error">{error}</p>}

      {cerrado ? (
        <p className="mc-nota">
          Este ticket está cerrado. Si necesitas más ayuda, <Link to="/cuenta/tickets" className="mc-link">abre uno nuevo</Link>.
        </p>
      ) : (
        <form className="mc-card mc-form" onSubmit={responder}>
          <label>
            Tu respuesta
            <textarea required rows={3} maxLength={2000} value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
          </label>
          <div className="mc-actions">
            <Button type="submit" variant="lavender" disabled={enviando || !mensaje.trim()}>
              {enviando ? "Enviando..." : "Enviar"}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useClienteAuth } from "../../context/ClienteAuthContext";
import { getMiMonedero, getMisOrdenes, getMisTickets } from "../../services/api";
import { moneda, fechaCorta } from "../../utils/formato";
import { EstadoPedido } from "./Insignias";
import Button from "../../components/ui/Button";

export default function Perfil() {
  const { perfil } = useClienteAuth();
  const navigate = useNavigate();
  const [resumen, setResumen] = useState(null);

  useEffect(() => {
    Promise.all([
      getMiMonedero().catch(() => null),
      getMisOrdenes().catch(() => []),
      getMisTickets().catch(() => []),
    ]).then(([monedero, ordenes, tickets]) =>
      setResumen({
        saldo: monedero ? monedero.saldo : null,
        ordenes,
        ticketsActivos: tickets.filter((t) => t.estado !== "cerrado").length,
      })
    );
  }, []);

  const inicial = perfil.nombre?.charAt(0).toUpperCase() || "?";
  const recientes = resumen ? resumen.ordenes.slice(0, 3) : [];

  return (
    <>
      <h1 className="mc-titulo">Mi cuenta</h1>

      <div className="mc-card mc-perfil">
        <span className="mc-perfil__avatar">{inicial}</span>
        <div className="mc-perfil__datos">
          <p className="mc-perfil__nombre">{perfil.nombre}</p>
          <p>{perfil.correo}</p>
          <p>{perfil.telefono || "Sin teléfono registrado"}</p>
          {perfil.fecha_registro && <p className="mc-perfil__desde">Cliente desde {fechaCorta(perfil.fecha_registro)}</p>}
        </div>
        <Button variant="outline" onClick={() => navigate("/cuenta/datos")}>
          Editar datos
        </Button>
      </div>

      <div className="mc-stats">
        <Link to="/cuenta/monedero" className="mc-stat">
          <span className="mc-stat__label">Saldo del monedero</span>
          <span className="mc-stat__value">{resumen ? (resumen.saldo !== null ? moneda(resumen.saldo) : "—") : "..."}</span>
        </Link>
        <Link to="/cuenta/pedidos" className="mc-stat">
          <span className="mc-stat__label">Pedidos realizados</span>
          <span className="mc-stat__value">{resumen ? resumen.ordenes.length : "..."}</span>
        </Link>
        <Link to="/cuenta/tickets" className="mc-stat">
          <span className="mc-stat__label">Tickets abiertos</span>
          <span className="mc-stat__value">{resumen ? resumen.ticketsActivos : "..."}</span>
        </Link>
      </div>

      <h2 className="mc-subtitulo">Pedidos recientes</h2>
      {!resumen ? (
        <p>Cargando...</p>
      ) : recientes.length === 0 ? (
        <p className="mc-nota">Todavía no has hecho ningún pedido.</p>
      ) : (
        <div className="mc-scroll">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {recientes.map((o) => (
                <tr key={o.id} className="mc-row" onClick={() => navigate(`/cuenta/pedidos/${o.id}`)}>
                  <td><span className="mc-link">{o.folio_texto}</span></td>
                  <td>{fechaCorta(o.fecha)}</td>
                  <td>{moneda(o.total)}</td>
                  <td><EstadoPedido estado={o.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
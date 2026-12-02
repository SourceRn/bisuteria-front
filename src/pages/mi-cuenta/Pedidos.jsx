import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMisOrdenes } from "../../services/api";
import { moneda, fechaCorta } from "../../utils/formato";
import { EstadoPedido } from "./Insignias";
import Button from "../../components/ui/Button";

export default function Pedidos() {
  const navigate = useNavigate();
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getMisOrdenes()
      .then(setOrdenes)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <>
      <h1 className="mc-titulo">Mis pedidos</h1>

      {error && <p className="mc-error">{error}</p>}

      {cargando ? (
        <p>Cargando...</p>
      ) : ordenes.length === 0 ? (
        <div className="mc-card mc-vacio">
          <p>Todavía no has hecho ningún pedido.</p>
          <Button as={Link} to="/tienda" variant="lavender">
            Ir a la tienda
          </Button>
        </div>
      ) : (
        <div className="mc-scroll">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Piezas</th>
                <th>Total</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {ordenes.map((o) => (
                <tr key={o.id} className="mc-row" onClick={() => navigate(`/cuenta/pedidos/${o.id}`)}>
                  <td><span className="mc-link">{o.folio_texto}</span></td>
                  <td>{fechaCorta(o.fecha)}</td>
                  <td>{o.unidades}</td>
                  <td>{moneda(o.total)}</td>
                  <td><EstadoPedido estado={o.estado} /></td>
                  <td><span className="mc-link">Ver detalle →</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
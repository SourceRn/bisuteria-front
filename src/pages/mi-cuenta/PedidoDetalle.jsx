import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMiOrden } from "../../services/api";
import { moneda, fechaHora } from "../../utils/formato";
import { EstadoPedido } from "./Insignias";
import Button from "../../components/ui/Button";

const METODOS = {
  tarjeta: "Tarjeta de crédito / débito",
  paypal: "PayPal",
  transferencia: "Transferencia bancaria",
  monedero: "Monedero",
};

// El backend ya entrega solo los pasos visibles; aqui se traducen a lenguaje de cliente
const PASOS = {
  "Creando orden": "Pedido recibido",
  "Registrando pago": "Pago registrado",
  "Finalizando operación": "Pedido confirmado",
  "Orden en envío": "Tu pedido va en camino",
  "Orden entregada": "Pedido entregado",
  "Reembolsando pago": "Pago reembolsado",
  "Orden cancelada": "Pedido cancelado",
};

export default function PedidoDetalle() {
  const { id } = useParams();
  const [orden, setOrden] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setCargando(true);
    getMiOrden(id)
      .then(setOrden)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <p>Cargando...</p>;

  if (error || !orden) {
    return (
      <>
        <p className="mc-error">{error || "No encontramos ese pedido."}</p>
        <Link to="/cuenta/pedidos" className="mc-link">← Volver a mis pedidos</Link>
      </>
    );
  }

  return (
    <>
      <Link to="/cuenta/pedidos" className="mc-volver">← Mis pedidos</Link>

      <div className="mc-cabecera">
        <h1 className="mc-titulo">Pedido {orden.folio_texto}</h1>
        <EstadoPedido estado={orden.estado} />
      </div>
      <p className="mc-nota">Realizado el {fechaHora(orden.fecha)}</p>

      <h2 className="mc-subtitulo">Seguimiento</h2>
      <ol className="mc-timeline">
        {orden.seguimiento.map((s, i) => (
          <li key={i}>
            <span className="mc-timeline__punto" />
            <div>
              <p className="mc-timeline__paso">{PASOS[s.paso] || s.paso}</p>
              <p className="mc-timeline__fecha">{fechaHora(s.fecha)}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mc-subtitulo">Productos</h2>
      <div className="mc-scroll">
        <table className="mc-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cant.</th>
              <th>Precio</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {orden.items.map((i) => (
              <tr key={i.producto_id}>
                <td>
                  <div className="mc-producto">
                    {i.imagen_url ? <img src={i.imagen_url} alt="" className="mc-producto__img" /> : <span className="mc-producto__img" />}
                    <div>
                      {i.nombre}
                      {i.descuento > 0 && i.promocion_nombre && <p className="mc-producto__promo">{i.promocion_nombre}</p>}
                    </div>
                  </div>
                </td>
                <td>{i.cantidad}</td>
                <td>{moneda(i.precio_unitario)}</td>
                <td>{moneda(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mc-card mc-desglose">
        <div><span>Subtotal</span><span>{moneda(orden.subtotal)}</span></div>
        {orden.descuento > 0 && (
          <div className="is-descuento"><span>Descuento</span><span>−{moneda(orden.descuento)}</span></div>
        )}
        {orden.impuestos_detalle.length > 0
          ? orden.impuestos_detalle.map((t) => (
              <div key={t.id || t.nombre}><span>{t.nombre} ({t.tasa}%)</span><span>{moneda(t.monto)}</span></div>
            ))
          : orden.impuestos > 0 && <div><span>Impuestos</span><span>{moneda(orden.impuestos)}</span></div>}
        <div className="mc-desglose__total"><span>Total</span><span>{moneda(orden.total)}</span></div>
      </div>

      <div className="mc-dos">
        <div className="mc-card">
          <h2 className="mc-subtitulo">Pago</h2>
          {orden.pago ? (
            <>
              <p>{METODOS[orden.pago.metodo]}</p>
              <p className="mc-nota">Referencia {orden.pago.referencia}</p>
              {orden.pago.estado === "reembolsado" && <p className="mc-nota">Este pago fue reembolsado.</p>}
            </>
          ) : (
            <p className="mc-nota">Sin información de pago.</p>
          )}
        </div>

        <div className="mc-card">
          <h2 className="mc-subtitulo">Entrega</h2>
          {orden.direccion_envio ? (
            <>
              <p>{orden.direccion_envio.nombre}</p>
              <p className="mc-nota">{orden.direccion_envio.direccion}</p>
              {orden.direccion_envio.telefono && <p className="mc-nota">Tel. {orden.direccion_envio.telefono}</p>}
            </>
          ) : (
            <p className="mc-nota">Sin dirección registrada.</p>
          )}
        </div>
      </div>

      <div className="mc-actions">
        <Button as={Link} to={`/cuenta/tickets?orden=${orden.id}`} variant="outline">
          Necesito ayuda con este pedido
        </Button>
      </div>
    </>
  );
}
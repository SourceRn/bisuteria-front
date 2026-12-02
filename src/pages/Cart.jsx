import { Link } from "react-router-dom";
import { IconMinus, IconPlus, IconX, IconTrash } from "@tabler/icons-react";
import { useCart } from "../context/CartContext";
import useCotizacion from "../hooks/useCotizacion";
import ResumenCotizacion from "../components/cart/ResumenCotizacion";
import Button from "../components/ui/Button";
import { moneda } from "../utils/formato";
import "./Cart.css";

export default function Cart() {
  const { items, actualizarCantidad, quitarProducto, vaciarCarrito, totalItems } = useCart();
  const { cotizacion, cargando, error } = useCotizacion(items);

  function handleVaciar() {
    if (window.confirm("¿Vaciar todo el carrito?")) vaciarCarrito();
  }

  if (items.length === 0) {
    return (
      <section className="container cart cart--empty">
        <h1>Tu carrito está vacío</h1>
        <p>Explora nuestra tienda y encuentra tu próxima pieza.</p>
        <Button as={Link} to="/tienda" variant="lavender">
          Ir a la tienda
        </Button>
      </section>
    );
  }

  return (
    <section className="container cart">
      <div className="cart__header">
        <h1 className="cart__title">Mi carrito ({totalItems})</h1>
        <button className="cart__clear" onClick={handleVaciar}>
          <IconTrash size={14} stroke={1.8} /> Vaciar carrito
        </button>
      </div>

      <div className="cart__layout">
        <ul className="cart__items">
          {items.map(({ product, cantidad }) => {
            const foto = product.imagen || product.imagen_url;
            const enPromo = product.precio_lista != null && product.precio < product.precio_lista;

            return (
              <li key={product.id} className="cart-item">
                <div className={`cart-item__thumb ${foto ? "" : `cart-item__thumb--${product.colorTema || "lavender"}`}`}>
                  {foto && <img src={foto} alt={product.nombre} className="cart-item__photo" loading="lazy" />}
                </div>

                <div className="cart-item__info">
                  <p className="cart-item__name">{product.nombre}</p>
                  <p className="cart-item__stone">{product.piedra || product.categoria}</p>
                </div>

                <div className="cart-item__qty">
                  <button onClick={() => actualizarCantidad(product.id, cantidad - 1)} aria-label="Disminuir cantidad">
                    <IconMinus size={13} />
                  </button>
                  <span>{cantidad}</span>
                  <button
                    onClick={() => actualizarCantidad(product.id, cantidad + 1)}
                    disabled={cantidad >= product.stock_actual}
                    aria-label="Aumentar cantidad"
                  >
                    <IconPlus size={13} />
                  </button>
                </div>

                <div className="cart-item__price-box">
                  <p className="cart-item__price">{moneda(product.precio * cantidad)}</p>
                  {enPromo && <p className="cart-item__old">{moneda(product.precio_lista * cantidad)}</p>}
                </div>

                <button
                  className="cart-item__remove"
                  onClick={() => quitarProducto(product.id)}
                  aria-label={`Quitar ${product.nombre} del carrito`}
                >
                  <IconX size={16} />
                </button>
              </li>
            );
          })}
        </ul>

        <aside className="cart__summary">
          <h2>Resumen</h2>
          <ResumenCotizacion cotizacion={cotizacion} cargando={cargando} error={error} />
          <Button as={Link} to="/checkout" variant="primary" style={{ width: "100%" }}>
            Continuar compra
          </Button>
        </aside>
      </div>
    </section>
  );
}
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { IconFlower, IconHeart, IconHeartFilled, IconMinus, IconPlus, IconCheck } from "@tabler/icons-react";
import { getCatalogo } from "../services/catalogo";
import { useCart } from "../context/CartContext";
import { useFavorites } from "../context/FavoritesContext";
import Button from "../components/ui/Button";
import { moneda } from "../utils/formato";
import "./ProductDetail.css";

export default function ProductDetail() {
  const { id } = useParams();
  const { agregarProducto, items } = useCart();
  const { esFavorito, toggleFavorito } = useFavorites();
  const [product, setProduct] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    setCargando(true);
    setImgError(false);
    setCantidad(1);
    getCatalogo()
      .then((data) => setProduct(data.find((p) => p.id === id) || null))
      .catch(() => setProduct(null))
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) {
    return (
      <section className="container" style={{ padding: "60px 24px" }}>
        <p>Cargando...</p>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="container" style={{ padding: "60px 24px" }}>
        <p>No encontramos esa pieza.</p>
        <Link to="/tienda">Volver a la tienda</Link>
      </section>
    );
  }

  const enCarrito = items.find((i) => i.product.id === product.id)?.cantidad || 0;
  const disponible = Math.max(product.stock_actual - enCarrito, 0);
  const cantidadValida = Math.min(Math.max(cantidad, 1), Math.max(disponible, 1));

  const mostrarFoto = product.imagen_url && !imgError;
  const enPromo = product.precio_lista != null && product.precio < product.precio_lista;
  const descuentoPct = enPromo ? Math.round((1 - product.precio / product.precio_lista) * 100) : 0;

  function handleAgregar() {
    agregarProducto(product, cantidadValida);
    setAgregado(true);
    setCantidad(1);
    setTimeout(() => setAgregado(false), 1200);
  }

  return (
    <section className="product-detail container">
      <div className={`product-detail__image ${mostrarFoto ? "" : "product-detail__image--lavender"}`}>
        {mostrarFoto ? (
          <img
            src={product.imagen_url}
            alt={product.nombre}
            className="product-detail__photo"
            onError={() => setImgError(true)}
          />
        ) : (
          <IconFlower size={64} stroke={1.2} />
        )}
      </div>

      <div className="product-detail__info">
        <p className="product-detail__stone">{product.categoria || "Pieza artesanal"}</p>
        <h1 className="product-detail__name">{product.nombre}</h1>

        <div className="product-detail__price-row">
          <p className="product-detail__price">{moneda(product.precio)}</p>
          {enPromo && (
            <>
              <p className="product-detail__old-price">{moneda(product.precio_lista)}</p>
              <span className="product-detail__promo">−{descuentoPct}%</span>
            </>
          )}
        </div>
        {enPromo && product.promocion && <p className="product-detail__promo-nombre">{product.promocion.nombre}</p>}

        <p className="product-detail__desc">{product.descripcion || "Pieza hecha a mano."}</p>

        <p className="product-detail__stock">
          En stock ({product.stock_actual} {product.stock_actual === 1 ? "pieza" : "piezas"})
          {product.stock_actual <= 3 && " · ¡últimas disponibles!"}
        </p>

        <div className="product-detail__qty">
          <span>Cantidad</span>
          <div className="product-detail__qty-control">
            <button type="button" onClick={() => setCantidad(cantidadValida - 1)} disabled={cantidadValida <= 1} aria-label="Quitar una pieza">
              <IconMinus size={14} />
            </button>
            <input
              type="number"
              min="1"
              max={Math.max(disponible, 1)}
              value={cantidadValida}
              onChange={(e) => setCantidad(parseInt(e.target.value, 10) || 1)}
              aria-label="Cantidad"
            />
            <button type="button" onClick={() => setCantidad(cantidadValida + 1)} disabled={cantidadValida >= disponible} aria-label="Agregar una pieza">
              <IconPlus size={14} />
            </button>
          </div>
        </div>

        <div className="product-detail__actions">
          <Button variant="lavender" onClick={handleAgregar} disabled={disponible === 0}>
            {agregado ? (
              <>
                <IconCheck size={16} stroke={2.5} /> Agregado
              </>
            ) : (
              "Agregar al carrito"
            )}
          </Button>

          <button
            className="product-detail__fav"
            onClick={() => toggleFavorito(product.id)}
            aria-label={esFavorito(product.id) ? `Quitar ${product.nombre} de favoritos` : `Agregar ${product.nombre} a favoritos`}
          >
            {esFavorito(product.id) ? <IconHeartFilled size={19} /> : <IconHeart size={19} stroke={1.6} />}
          </button>
        </div>

        {disponible === 0 && <p className="product-detail__aviso">Ya tienes todas las piezas disponibles en tu carrito.</p>}
      </div>
    </section>
  );
}
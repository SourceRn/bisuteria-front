import { Link } from "react-router-dom";
import { IconPlus, IconCheck, IconFlower, IconLeaf, IconSparkles, IconHeartFilled, IconHeart } from "@tabler/icons-react";
import { useCart } from "../../context/CartContext";
import { useFavorites } from "../../context/FavoritesContext";
import { useState } from "react";
import { moneda } from "../../utils/formato";
import "./ProductCard.css";

const ICONOS = {
  lavender: IconFlower,
  sage: IconLeaf,
  violet: IconSparkles,
  gold: IconSparkles,
};

export default function ProductCard({ product }) {
  const { agregarProducto } = useCart();
  const { esFavorito, toggleFavorito } = useFavorites();
  const favorito = esFavorito(product.id);
  const [agregado, setAgregado] = useState(false);
  const [imgError, setImgError] = useState(false);

  const imagen = product.imagen_url || product.imagen;
  const tema = product.colorTema || "lavender";
  const Icono = ICONOS[tema] || IconSparkles;
  const mostrarFoto = imagen && !imgError;

  const enPromo = product.precio_lista != null && product.precio < product.precio_lista;
  const descuentoPct = enPromo ? Math.round((1 - product.precio / product.precio_lista) * 100) : 0;

  function handleAgregar(e) {
    e.preventDefault();
    agregarProducto(product, 1);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 900);
  }

  function handleFavorito(e) {
    e.preventDefault();
    toggleFavorito(product.id);
  }

  return (
    <Link to={`/producto/${product.id}`} className="product-card">
      <button
        className="product-card__fav"
        onClick={handleFavorito}
        aria-label={favorito ? `Quitar ${product.nombre} de favoritos` : `Agregar ${product.nombre} a favoritos`}
      >
        {favorito ? <IconHeartFilled size={16} /> : <IconHeart size={16} stroke={1.6} />}
      </button>

      {enPromo ? (
        <span className="product-card__badge product-card__badge--promo">−{descuentoPct}%</span>
      ) : (
        product.nuevo && <span className="product-card__badge">Nuevo</span>
      )}

      <div className={`product-card__image ${mostrarFoto ? "" : `product-card__image--${tema}`}`}>
        {mostrarFoto ? (
          <img
            src={imagen}
            alt={product.nombre}
            className="product-card__photo"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <Icono size={30} stroke={1.4} style={tema === "gold" ? { opacity: 0.6 } : undefined} />
        )}
      </div>

      <div className="product-card__info">
        <p className="product-card__name">{product.nombre}</p>
        <p className="product-card__stone">{product.piedra || product.categoria}</p>

        <div className="product-card__footer">
          <div className="product-card__prices">
            <p className="product-card__price">{moneda(product.precio)}</p>
            {enPromo && <p className="product-card__old-price">{moneda(product.precio_lista)}</p>}
          </div>
          <button
            className={`product-card__add product-card__add--${tema} ${agregado ? "is-added" : ""}`}
            onClick={handleAgregar}
            aria-label={`Agregar ${product.nombre} al carrito`}
          >
            {agregado ? <IconCheck size={14} stroke={2.5} /> : <IconPlus size={14} stroke={2} />}
          </button>
        </div>
      </div>
    </Link>
  );
}
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconSearch, IconX } from "@tabler/icons-react";
import { getCatalogo } from "../../services/catalogo";
import { moneda } from "../../utils/formato";
import "./SearchOverlay.css";

export default function SearchOverlay({ isOpen, onClose }) {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState(null); // null = aun no cargado
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Enfoca el input al abrir y carga el catalogo real la primera vez
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    if (products === null) {
      getCatalogo()
        .then(setProducts)
        .catch(() => {}); // si falla, se reintenta la proxima vez que se abra
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onClose();
    }
    if (isOpen) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const termino = query.trim().toLowerCase();

  const resultados =
    termino && products
      ? products
          .filter(
            (p) =>
              p.nombre.toLowerCase().includes(termino) ||
              (p.categoria || "").toLowerCase().includes(termino) ||
              (p.descripcion || "").toLowerCase().includes(termino)
          )
          .slice(0, 4)
      : [];

  function verTodos() {
    navigate(`/tienda?buscar=${encodeURIComponent(query.trim())}`);
    onClose();
    setQuery("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (termino) verTodos();
  }

  return (
    <>
      <div className="search-overlay__backdrop" onClick={onClose} />
      <div className="search-overlay">
        <form className="search-overlay__form" onSubmit={handleSubmit}>
          <IconSearch size={18} stroke={1.6} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Buscar por nombre o categoría..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" onClick={onClose} aria-label="Cerrar búsqueda">
            <IconX size={18} stroke={1.6} />
          </button>
        </form>

        {termino && (
          <div className="search-overlay__results">
            {products === null ? (
              <p className="search-overlay__empty">Buscando...</p>
            ) : resultados.length === 0 ? (
              <p className="search-overlay__empty">No encontramos piezas con "{query}".</p>
            ) : (
              <>
                <ul className="search-overlay__list">
                  {resultados.map((p) => (
                    <li key={p.id}>
                      <Link
                        to={`/producto/${p.id}`}
                        onClick={() => {
                          onClose();
                          setQuery("");
                        }}
                        className="search-overlay__item"
                      >
                        <span className="search-overlay__dot search-overlay__dot--lavender">
                          {p.imagen && <img src={p.imagen} alt="" className="search-overlay__photo" />}
                        </span>
                        <div>
                          <p className="search-overlay__item-name">{p.nombre}</p>
                          <p className="search-overlay__item-stone">{p.categoria}</p>
                        </div>
                        <span className="search-overlay__item-price">{moneda(p.precio)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button className="search-overlay__all" onClick={verTodos}>
                  Ver todos los resultados →
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
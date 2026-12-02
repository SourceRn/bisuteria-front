import { useState, useEffect, useMemo } from "react";
import { IconAdjustmentsHorizontal, IconX } from "@tabler/icons-react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ui/ProductCard";
import FilterSidebar from "../components/shop/FilterSidebar";
import SortDropdown from "../components/shop/SortDropdown";
import PromoBanner from "../components/shop/PromoBanner";
import { getCatalogo } from "../services/catalogo";
import "./Shop.css";

const ORDENES = ["novedad", "vendidos", "precio-asc", "precio-desc"];

const COMPARADORES = {
  novedad: (a, b) => new Date(b.fecha_registro) - new Date(a.fecha_registro),
  vendidos: (a, b) => b.total_vendido - a.total_vendido,
  "precio-asc": (a, b) => a.precio - b.precio,
  "precio-desc": (a, b) => b.precio - a.precio,
};

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [filtros, setFiltros] = useState({ categoria: [], piedra: [], intencion: [] });
  const [showFilters, setShowFilters] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const busquedaURL = searchParams.get("buscar") || "";
  const soloPromos = searchParams.get("promo") === "1";
  const ordenURL = searchParams.get("orden");
  const orden = ORDENES.includes(ordenURL) ? ordenURL : "novedad";

  function cambiarParam(clave, valor) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (valor) next.set(clave, valor);
        else next.delete(clave);
        return next;
      },
      { replace: true }
    );
  }

  useEffect(() => {
    getCatalogo()
      .then(setProducts)
      .catch((err) => setErrorCarga(err.message))
      .finally(() => setCargando(false));
  }, []);

  const opciones = useMemo(
    () => ({
      categorias: [...new Set(products.map((p) => p.categoria).filter(Boolean))],
      piedras: [],
      intenciones: [],
    }),
    [products]
  );

  const productosFiltrados = useMemo(() => {
    const termino = busquedaURL.trim().toLowerCase();

    const lista = products.filter((p) => {
      const pasaCategoria = filtros.categoria.length === 0 || filtros.categoria.includes(p.categoria);
      const pasaPromo = !soloPromos || p.precio_promocional != null;
      const pasaBusqueda =
        !termino ||
        p.nombre.toLowerCase().includes(termino) ||
        (p.categoria || "").toLowerCase().includes(termino) ||
        (p.descripcion || "").toLowerCase().includes(termino);
      return pasaCategoria && pasaPromo && pasaBusqueda;
    });

    return [...lista].sort(COMPARADORES[orden]);
  }, [products, filtros, orden, busquedaURL, soloPromos]);

  return (
    <section className="shop container">
      <h1 className="shop__title">Tienda</h1>
      <p className="shop__subtitle">
        {productosFiltrados.length} de {products.length} piezas
      </p>

      <PromoBanner texto="Envío incluido en todos tus pedidos" imagen="/images/banners/promo-tienda.jpg" />

      {busquedaURL && (
        <div className="shop__search-chip">
          <span>
            Resultados para: <strong>"{busquedaURL}"</strong>
          </span>
          <button onClick={() => cambiarParam("buscar", null)} aria-label="Quitar búsqueda">
            <IconX size={14} stroke={2} />
          </button>
        </div>
      )}

      {soloPromos && (
        <div className="shop__search-chip">
          <span>
            Mostrando: <strong>Promociones</strong>
          </span>
          <button onClick={() => cambiarParam("promo", null)} aria-label="Quitar filtro de promociones">
            <IconX size={14} stroke={2} />
          </button>
        </div>
      )}

      {cargando ? (
        <p style={{ padding: "40px 0", color: "var(--color-text-soft)" }}>Cargando piezas...</p>
      ) : errorCarga ? (
        <p style={{ padding: "40px 0", color: "#B85C5C" }}>No se pudo cargar el catálogo: {errorCarga}</p>
      ) : (
        <div className="shop__layout">
          <FilterSidebar
            filtros={filtros}
            setFiltros={setFiltros}
            opciones={opciones}
            isOpen={showFilters}
            onClose={() => setShowFilters(false)}
          />

          <div className="shop__results">
            <div className="shop__toolbar">
              <button className="shop__filter-btn" onClick={() => setShowFilters(true)}>
                <IconAdjustmentsHorizontal size={16} stroke={1.6} />
                Filtrar
              </button>
              <SortDropdown orden={orden} setOrden={(v) => cambiarParam("orden", v === "novedad" ? null : v)} />
            </div>

            {productosFiltrados.length === 0 ? (
              <p className="shop__empty">No hay piezas con esos filtros. Prueba quitando alguno.</p>
            ) : (
              <div className="shop__grid">
                {productosFiltrados.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
import { Link } from "react-router-dom";
import { IconSparkles, IconTag, IconFlame } from "@tabler/icons-react";
import "./CategoryTiles.css";

const TILES = [
  { to: "/tienda?orden=novedad", label: "Novedades", Icono: IconSparkles, tono: "lavender" },
  { to: "/tienda?promo=1", label: "Promociones", Icono: IconTag, tono: "gold" },
  { to: "/tienda?orden=vendidos", label: "Más vendidos", Icono: IconFlame, tono: "sage" },
];

export default function CategoryTiles() {
  return (
    <nav className="tiles container" aria-label="Explorar por tipo">
      {TILES.map(({ to, label, Icono, tono }) => (
        <Link key={label} to={to} className={`tiles__item tiles__item--${tono}`}>
          <Icono size={26} stroke={1.5} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
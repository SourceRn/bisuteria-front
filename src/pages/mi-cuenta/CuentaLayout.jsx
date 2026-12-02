import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { IconUser, IconPackage, IconWallet, IconId, IconMapPin, IconHeadset, IconLogout } from "@tabler/icons-react";
import { useClienteAuth } from "../../context/ClienteAuthContext";
import Button from "../../components/ui/Button";
import "./mi-cuenta.css";

const LINKS = [
  { to: "/cuenta/perfil", label: "Mi cuenta", Icono: IconUser },
  { to: "/cuenta/pedidos", label: "Mis pedidos", Icono: IconPackage },
  { to: "/cuenta/monedero", label: "Mi monedero", Icono: IconWallet },
  { to: "/cuenta/datos", label: "Mis datos", Icono: IconId },
  { to: "/cuenta/direcciones", label: "Direcciones", Icono: IconMapPin },
  { to: "/cuenta/tickets", label: "Atención a clientes", Icono: IconHeadset },
];

// Guardian de toda el area: las paginas hijas ya no revisan la sesion por su cuenta.
export default function CuentaLayout() {
  const { session, perfil, cargando, logout, recargarPerfil } = useClienteAuth();
  const navigate = useNavigate();
  const [demora, setDemora] = useState(false);

  // Con sesion pero sin perfil puede ser que aun este cargando o que la cuenta no sea de cliente
  useEffect(() => {
    if (!session || perfil) {
      setDemora(false);
      return;
    }
    const t = setTimeout(() => setDemora(true), 4000);
    return () => clearTimeout(t);
  }, [session, perfil]);

  async function handleLogout() {
    await logout();
    navigate("/cuenta");
  }

  if (cargando) {
    return (
      <section className="container mc-estado">
        <p>Cargando tu cuenta...</p>
      </section>
    );
  }

  if (!session) return <Navigate to="/cuenta" replace />;

  if (!perfil) {
    return (
      <section className="container mc-estado">
        {demora ? (
          <>
            <p>No pudimos cargar tu cuenta.</p>
            <div className="mc-actions">
              <Button variant="lavender" onClick={recargarPerfil}>
                Reintentar
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                Cerrar sesión
              </Button>
            </div>
          </>
        ) : (
          <p>Cargando tu cuenta...</p>
        )}
      </section>
    );
  }

  return (
    <section className="container mc-layout">
      <nav className="mc-nav" aria-label="Mi cuenta">
        {LINKS.map(({ to, label, Icono }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `mc-nav__link ${isActive ? "is-active" : ""}`}>
            <Icono size={18} stroke={1.6} />
            {label}
          </NavLink>
        ))}
        <button className="mc-nav__link mc-nav__logout" onClick={handleLogout}>
          <IconLogout size={18} stroke={1.6} />
          Cerrar sesión
        </button>
      </nav>

      <div className="mc-main">
        <Outlet />
      </div>
    </section>
  );
}
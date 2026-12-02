import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useClienteAuth } from "../context/ClienteAuthContext";
import { cambiarContrasena } from "../services/api";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import "./Cuenta.css";

export default function Restablecer() {
  const navigate = useNavigate();
  const { session, cargando } = useClienteAuth();

  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (password !== confirmar) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setEnviando(true);
    try {
      await cambiarContrasena(password);
      setListo(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) {
    return (
      <section className="container cuenta">
        <p>Cargando...</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="container cuenta">
        <div className="cuenta__card" style={{ textAlign: "center" }}>
          <h1 className="cuenta__title">Enlace no válido</h1>
          <p className="cuenta__sub">El enlace para restablecer tu contraseña no es válido o ya expiró.</p>
          <Button as={Link} to="/cuenta" variant="lavender">
            Solicitar uno nuevo
          </Button>
        </div>
      </section>
    );
  }

  if (listo) {
    return (
      <section className="container cuenta">
        <div className="cuenta__card" style={{ textAlign: "center" }}>
          <h1 className="cuenta__title">Contraseña actualizada</h1>
          <p className="cuenta__sub">Ya puedes usar tu nueva contraseña.</p>
          <Button variant="lavender" onClick={() => navigate("/cuenta/perfil")}>
            Ir a mi cuenta
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="container cuenta">
      <div className="cuenta__card">
        <h1 className="cuenta__title">Nueva contraseña</h1>
        <p className="cuenta__sub">
          Cuenta: <strong>{session.user.email}</strong>
        </p>

        <form className="cuenta__form" onSubmit={handleSubmit}>
          <label>
            Nueva contraseña
            <PasswordInput required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label>
            Confirmar contraseña
            <PasswordInput required minLength={6} value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
          </label>

          {error && <p className="cuenta__error">{error}</p>}

          <Button type="submit" variant="lavender" disabled={enviando}>
            {enviando ? "Guardando..." : "Guardar contraseña"}
          </Button>
        </form>
      </div>
    </section>
  );
}
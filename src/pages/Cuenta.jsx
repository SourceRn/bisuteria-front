import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useClienteAuth } from "../context/ClienteAuthContext";
import {
  iniciarSesionCliente,
  registrarCliente,
  vincularCuenta,
  solicitarRecuperacion,
  getMiPerfilCliente,
} from "../services/api";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import "./Cuenta.css";

const TITULOS = { login: "Iniciar sesión", registro: "Crear cuenta", recuperar: "Recuperar contraseña" };

export default function Cuenta() {
  const navigate = useNavigate();
  const { session, perfil, cargando, logout, recargarPerfil } = useClienteAuth();

  const [modo, setModo] = useState("login"); // login | registro | recuperar
  const [form, setForm] = useState({ nombre: "", telefono: "", correo: "", password: "", confirmar: "" });
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Si ya hay sesion, no tiene sentido mostrar el acceso
  if (!cargando && session && perfil) return <Navigate to="/cuenta/perfil" replace />;

  function setCampo(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  function cambiarModo(nuevo) {
    setModo(nuevo);
    setError(null);
    setAviso(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);

    try {
      if (modo === "login") {
        await iniciarSesionCliente(form.correo, form.password);

        // Las cuentas del personal comparten Supabase Auth pero no son clientes
        const cliente = await getMiPerfilCliente();
        if (!cliente) {
          await logout();
          throw new Error("Esta cuenta no es de cliente. Si eres del equipo, usa el panel que te corresponde.");
        }
        await recargarPerfil();
        navigate("/cuenta/perfil");
      } else if (modo === "registro") {
        if (form.password !== form.confirmar) throw new Error("Las contraseñas no coinciden");

        await registrarCliente(form.correo, form.password);
        await vincularCuenta({ nombre: form.nombre, telefono: form.telefono });
        await recargarPerfil();
        navigate("/cuenta/perfil");
      } else {
        // No se revela si el correo existe: la respuesta siempre es la misma
        await solicitarRecuperacion(form.correo);
        setAviso(
          "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y la carpeta de spam."
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="container cuenta">
      <div className="cuenta__card">
        <h1 className="cuenta__title">{TITULOS[modo]}</h1>

        {modo === "recuperar" && (
          <p className="cuenta__sub">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
        )}

        <form className="cuenta__form" onSubmit={handleSubmit}>
          {modo === "registro" && (
            <>
              <label>
                Nombre completo
                <input type="text" name="nombre" required minLength={2} value={form.nombre} onChange={setCampo} />
              </label>
              <label>
                Teléfono
                <input type="tel" name="telefono" value={form.telefono} onChange={setCampo} />
              </label>
            </>
          )}

          <label>
            Correo electrónico
            <input type="email" name="correo" required value={form.correo} onChange={setCampo} />
          </label>

          {modo !== "recuperar" && (
            <label>
              Contraseña
              <PasswordInput name="password" required minLength={6} value={form.password} onChange={setCampo} />
            </label>
          )}

          {modo === "registro" && (
            <label>
              Confirmar contraseña
              <PasswordInput name="confirmar" required minLength={6} value={form.confirmar} onChange={setCampo} />
            </label>
          )}

          {error && <p className="cuenta__error">{error}</p>}
          {aviso && <p className="cuenta__ok">{aviso}</p>}

          <Button type="submit" variant="lavender" disabled={enviando}>
            {enviando
              ? "Espera..."
              : modo === "login"
              ? "Ingresar"
              : modo === "registro"
              ? "Registrarme"
              : "Enviar enlace"}
          </Button>
        </form>

        {modo === "login" && (
          <button className="cuenta__toggle" onClick={() => cambiarModo("recuperar")}>
            ¿Olvidaste tu contraseña?
          </button>
        )}

        <button className="cuenta__toggle" onClick={() => cambiarModo(modo === "login" ? "registro" : "login")}>
          {modo === "login" ? "¿No tienes cuenta? Regístrate" : modo === "registro" ? "¿Ya tienes cuenta? Inicia sesión" : "Volver a iniciar sesión"}
        </button>
      </div>
    </section>
  );
}
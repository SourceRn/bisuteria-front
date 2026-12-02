import { useState } from "react";
import { useClienteAuth } from "../../context/ClienteAuthContext";
import { actualizarMiPerfil } from "../../services/api";
import Button from "../../components/ui/Button";

export default function Datos() {
  const { perfil, establecerPerfil } = useClienteAuth();
  const [form, setForm] = useState(() => ({ nombre: perfil.nombre, telefono: perfil.telefono || "" }));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [ok, setOk] = useState(false);

  function setCampo(e) {
    setOk(false);
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setOk(false);
    try {
      const actualizado = await actualizarMiPerfil({ nombre: form.nombre, telefono: form.telefono });
      establecerPerfil(actualizado);
      setOk(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <h1 className="mc-titulo">Mis datos</h1>

      <form className="mc-card mc-form" onSubmit={handleSubmit}>
        <label>
          Nombre completo
          <input type="text" name="nombre" required minLength={2} value={form.nombre} onChange={setCampo} />
        </label>
        <label>
          Teléfono
          <input type="tel" name="telefono" value={form.telefono} onChange={setCampo} />
        </label>
        <label>
          Correo electrónico
          <input type="email" value={perfil.correo} disabled />
          <small>El correo identifica tu cuenta y no se puede cambiar.</small>
        </label>

        {error && <p className="mc-error">{error}</p>}
        {ok && <p className="mc-ok">Datos actualizados.</p>}

        <div className="mc-actions">
          <Button type="submit" variant="lavender" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </>
  );
}
import { useEffect, useState } from "react";
import { useClienteAuth } from "../../context/ClienteAuthContext";
import {
  getMisDirecciones,
  crearMiDireccion,
  actualizarMiDireccion,
  eliminarMiDireccion,
} from "../../services/api";
import Button from "../../components/ui/Button";

const VACIA = { alias: "Casa", nombre: "", direccion: "", telefono: "", predeterminada: false };

export default function Direcciones() {
  const { perfil } = useClienteAuth();
  const [direcciones, setDirecciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [editando, setEditando] = useState(null); // null, o el formulario (con id si es edicion)
  const [guardando, setGuardando] = useState(false);

  function cargar() {
    getMisDirecciones()
      .then(setDirecciones)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }

  useEffect(cargar, []);

  function nueva() {
    setError(null);
    setEditando({ ...VACIA, nombre: perfil.nombre, telefono: perfil.telefono || "" });
  }

  function editar(d) {
    setError(null);
    setEditando({
      id: d.id,
      alias: d.alias,
      nombre: d.nombre,
      direccion: d.direccion,
      telefono: d.telefono || "",
      predeterminada: d.predeterminada,
    });
  }

  function setCampo(e) {
    const { name, type, checked, value } = e.target;
    setEditando((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);

    const datos = {
      alias: editando.alias.trim() || undefined,
      nombre: editando.nombre,
      direccion: editando.direccion,
      telefono: editando.telefono,
      predeterminada: editando.predeterminada,
    };

    try {
      if (editando.id) await actualizarMiDireccion(editando.id, datos);
      else await crearMiDireccion(datos);
      setEditando(null);
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function hacerPredeterminada(d) {
    setError(null);
    try {
      await actualizarMiDireccion(d.id, {
        alias: d.alias,
        nombre: d.nombre,
        direccion: d.direccion,
        telefono: d.telefono || "",
        predeterminada: true,
      });
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminar(d) {
    if (!window.confirm(`¿Eliminar la dirección "${d.alias}"?`)) return;
    setError(null);
    try {
      await eliminarMiDireccion(d.id);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="mc-cabecera">
        <h1 className="mc-titulo">Direcciones</h1>
        {!editando && (
          <Button variant="lavender" onClick={nueva}>
            + Nueva dirección
          </Button>
        )}
      </div>

      {error && <p className="mc-error">{error}</p>}

      {editando && (
        <form className="mc-card mc-form" onSubmit={guardar}>
          <h2 className="mc-subtitulo">{editando.id ? "Editar dirección" : "Nueva dirección"}</h2>

          <label>
            Nombre de la dirección
            <input type="text" name="alias" placeholder="Casa, Trabajo..." maxLength={30} value={editando.alias} onChange={setCampo} />
          </label>
          <label>
            Nombre de quien recibe *
            <input type="text" name="nombre" required minLength={2} value={editando.nombre} onChange={setCampo} />
          </label>
          <label>
            Dirección *
            <input type="text" name="direccion" required minLength={5} placeholder="Calle, número, colonia, ciudad" value={editando.direccion} onChange={setCampo} />
          </label>
          <label>
            Teléfono
            <input type="tel" name="telefono" value={editando.telefono} onChange={setCampo} />
          </label>
          <label className="mc-check">
            <input type="checkbox" name="predeterminada" checked={editando.predeterminada} onChange={setCampo} />
            Usar como dirección predeterminada
          </label>

          <div className="mc-actions">
            <Button type="button" variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="lavender" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        </form>
      )}

      {cargando ? (
        <p>Cargando...</p>
      ) : direcciones.length === 0 && !editando ? (
        <p className="mc-nota">Aún no tienes direcciones guardadas. Se guardan al comprar o puedes agregar una aquí.</p>
      ) : (
        <div className="mc-dirs">
          {direcciones.map((d) => (
            <article key={d.id} className="mc-card mc-dir">
              <div className="mc-dir__head">
                <strong>{d.alias}</strong>
                {d.predeterminada && <span className="mc-badge mc-badge--entregada">Predeterminada</span>}
              </div>
              <p>{d.nombre}</p>
              <p className="mc-dir__texto">{d.direccion}</p>
              {d.telefono && <p className="mc-dir__texto">Tel. {d.telefono}</p>}

              <div className="mc-dir__acciones">
                <button className="mc-btn-texto" onClick={() => editar(d)}>Editar</button>
                {!d.predeterminada && (
                  <button className="mc-btn-texto" onClick={() => hacerPredeterminada(d)}>Hacer predeterminada</button>
                )}
                <button className="mc-btn-texto mc-btn-texto--peligro" onClick={() => eliminar(d)}>Eliminar</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
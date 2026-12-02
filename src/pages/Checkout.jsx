import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconBrandPaypal, IconBuildingBank, IconCheck, IconCreditCard, IconLoader2, IconWallet } from "@tabler/icons-react";
import { useCart } from "../context/CartContext";
import { useClienteAuth } from "../context/ClienteAuthContext";
import useCotizacion from "../hooks/useCotizacion";
import ResumenCotizacion from "../components/cart/ResumenCotizacion";
import Button from "../components/ui/Button";
import PasswordInput from "../components/ui/PasswordInput";
import {
  obtenerOCrearCliente,
  registrarCliente,
  vincularCuenta,
  getMisDirecciones,
  crearMiDireccion,
  getMiMonedero,
} from "../services/api";
import { procesarOrdenPublica, verificarStock } from "../services/catalogo";
import { moneda } from "../utils/formato";
import "./Checkout.css";

const METODOS = [
  { id: "tarjeta", label: "Tarjeta de crédito / débito", Icono: IconCreditCard },
  { id: "paypal", label: "PayPal", Icono: IconBrandPaypal },
  { id: "transferencia", label: "Transferencia bancaria", Icono: IconBuildingBank },
  { id: "monedero", label: "Monedero", Icono: IconWallet },
];

const ETIQUETA_METODO = {
  tarjeta: "Tarjeta",
  paypal: "PayPal",
  transferencia: "Transferencia bancaria",
  monedero: "Monedero",
};

const centavos = (n) => Math.round(Number(n) * 100);

export default function Checkout() {
  const { items, vaciarCarrito } = useCart();
  const { session, perfil, cargando: cargandoAuth, establecerPerfil } = useClienteAuth();
  const { cotizacion, cargando: cotizando, error: errorCotizacion } = useCotizacion(items);

  // Una clave por intento de compra: un doble clic o un reintento no cobra dos veces
  const claveRef = useRef(crypto.randomUUID());

  const [form, setForm] = useState({ nombre: "", correo: "", telefono: "", direccion: "" });
  const [crearCuenta, setCrearCuenta] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");

  const [direcciones, setDirecciones] = useState([]);
  const [direccionId, setDireccionId] = useState("nueva");
  const [nueva, setNueva] = useState({ nombre: "", direccion: "", telefono: "" });
  const [guardarDireccion, setGuardarDireccion] = useState(true);

  const [metodo, setMetodo] = useState("tarjeta");
  const [saldo, setSaldo] = useState(null);

  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [resultado, setResultado] = useState(null);

  const logueado = Boolean(perfil);

  // Con sesion: direcciones guardadas y saldo del monedero
  useEffect(() => {
    if (!perfil) return;

    setNueva((p) => ({ ...p, nombre: p.nombre || perfil.nombre, telefono: p.telefono || perfil.telefono || "" }));

    getMisDirecciones()
      .then((lista) => {
        setDirecciones(lista);
        const preferida = lista.find((d) => d.predeterminada) || lista[0];
        setDireccionId(preferida ? preferida.id : "nueva");
      })
      .catch(() => {});

    getMiMonedero()
      .then((m) => setSaldo(m.saldo))
      .catch(() => setSaldo(0));
  }, [perfil]);

  // Sin sesion no hay monedero
  useEffect(() => {
    if (!logueado && metodo === "monedero") setMetodo("tarjeta");
  }, [logueado, metodo]);

  const total = cotizacion?.total ?? 0;
  const saldoSuficiente = saldo !== null && centavos(saldo) >= centavos(total);
  const saldoDespues = saldo !== null ? (centavos(saldo) - centavos(total)) / 100 : null;

  const itemsParaOrden = () => items.map((i) => ({ producto_id: i.product.id, cantidad: i.cantidad }));

  function setCampo(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  function setCampoNueva(e) {
    setNueva((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function validarStock() {
    const r = await verificarStock(itemsParaOrden());
    if (!r.valido) {
      const detalle = r.problemas
        .map((p) =>
          p.motivo === "stock_insuficiente"
            ? `${p.nombre}: solo quedan ${p.disponible} disponibles (pediste ${p.solicitado})`
            : `${p.nombre}: ya no está disponible`
        )
        .join(". ");
      throw new Error(`No pudimos completar tu pedido: ${detalle}`);
    }
  }

  function direccionDeEntrega() {
    if (perfil) {
      if (direccionId !== "nueva") {
        const d = direcciones.find((x) => x.id === direccionId);
        return { nombre: d.nombre, direccion: d.direccion, telefono: d.telefono || "" };
      }
      return { nombre: nueva.nombre, direccion: nueva.direccion, telefono: nueva.telefono };
    }
    return { nombre: form.nombre, direccion: form.direccion, telefono: form.telefono };
  }

  async function pagar() {
    setEnviando(true);
    setError(null);

    try {
      if (!perfil && crearCuenta && password !== confirmarPassword) {
        throw new Error("Las contraseñas no coinciden");
      }

      // Antes de crear nada (cliente, cuenta, orden), confirma que hay existencias
      await validarStock();

      const entrega = direccionDeEntrega();
      let clienteId = null; // solo para compras de invitado sin cuenta
      let cuentaNueva = false;

      if (!perfil) {
        if (crearCuenta) {
          await registrarCliente(form.correo, password);
          const cliente = await vincularCuenta({ nombre: form.nombre, telefono: form.telefono });
          establecerPerfil(cliente);
          cuentaNueva = true;
        } else {
          clienteId = await obtenerOCrearCliente({ nombre: form.nombre, correo: form.correo, telefono: form.telefono });
        }
      }

      const res = await procesarOrdenPublica({
        cliente_id: clienteId,
        items: itemsParaOrden(),
        metodo_pago: metodo,
        direccion_envio: entrega,
        clave_idempotencia: claveRef.current,
      });

      let saldoFinal = res.saldo_monedero ?? null;
      if (metodo === "monedero" && saldoFinal === null) {
        try {
          saldoFinal = (await getMiMonedero()).saldo;
        } catch {
          /* se muestra sin saldo */
        }
      }

      // La direccion se guarda DESPUES de comprar: no se guarda la de una compra que fallo
      const guardar = cuentaNueva || (perfil && direccionId === "nueva" && guardarDireccion);
      if (guardar) {
        crearMiDireccion({ alias: "Casa", ...entrega }).catch(() => {});
      }

      vaciarCarrito();
      claveRef.current = crypto.randomUUID();
      setResultado({ ...res, saldo: saldoFinal, conCuenta: Boolean(perfil) || cuentaNueva });
    } catch (err) {
      setError(err.message);
      setConfirmando(false);
    } finally {
      setEnviando(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (metodo === "monedero") {
      setConfirmando(true); // el monedero pide confirmar con el saldo a la vista
      return;
    }
    pagar();
  }

  /* ---------- Compra realizada ---------- */
  if (resultado) {
    const { orden, pago, saldo: saldoActual, conCuenta } = resultado;
    return (
      <section className="container checkout checkout--success">
        <span className="checkout__check">
          <IconCheck size={34} stroke={2.5} />
        </span>
        <h1>¡Compra realizada con éxito!</h1>

        <dl className="checkout__detalle">
          <div><dt>Orden</dt><dd>{orden.folio_texto}</dd></div>
          <div>
            <dt>Pago</dt>
            <dd>
              {ETIQUETA_METODO[orden.metodo_pago]}
              {pago?.referencia ? ` · ref. ${pago.referencia}` : ""}
            </dd>
          </div>
          <div><dt>Total pagado</dt><dd>{moneda(orden.total)}</dd></div>
          {saldoActual !== null && <div><dt>Saldo actual</dt><dd>{moneda(saldoActual)}</dd></div>}
        </dl>

        <p>
          {conCuenta
            ? "Puedes ver el detalle y el seguimiento de tu pedido en Mi cuenta."
            : "Guarda tu folio para cualquier aclaración. Con una cuenta podrás ver tus pedidos."}
        </p>

        <div className="checkout__acciones checkout__acciones--centro">
          {conCuenta && (
            <Button as={Link} to={`/cuenta/pedidos/${orden.id}`} variant="outline">
              Ver mi pedido
            </Button>
          )}
          <Button as={Link} to="/tienda" variant="lavender">
            Seguir comprando
          </Button>
        </div>
      </section>
    );
  }

  /* ---------- Carrito vacio ---------- */
  if (items.length === 0) {
    return (
      <section className="container checkout checkout--empty">
        <h1>Tu carrito está vacío</h1>
        <p>Agrega alguna pieza antes de continuar al pago.</p>
        <Button as={Link} to="/tienda" variant="lavender">
          Ir a la tienda
        </Button>
      </section>
    );
  }

  if (cargandoAuth || (session && !perfil)) {
    return (
      <section className="container checkout checkout--empty">
        <p>Cargando...</p>
      </section>
    );
  }

  /* ---------- Contenido principal segun el momento del pago ---------- */
  let principal;

  if (enviando) {
    principal = (
      <div className="checkout__procesando">
        <IconLoader2 size={40} stroke={1.5} className="checkout__spinner" />
        <h2>Procesando tu pedido...</h2>
        <p>No cierres esta ventana.</p>
      </div>
    );
  } else if (confirmando) {
    principal = (
      <div className="checkout__confirm">
        <h2>Pago con Monedero</h2>
        <dl>
          <div><dt>Saldo disponible</dt><dd>{moneda(saldo ?? 0)}</dd></div>
          <div><dt>Total a pagar</dt><dd>{moneda(total)}</dd></div>
          <div className="checkout__confirm-final">
            <dt>Saldo después del pago</dt>
            <dd className={saldoSuficiente ? "" : "is-negativo"}>
              {saldoSuficiente ? moneda(saldoDespues) : "Saldo insuficiente"}
            </dd>
          </div>
        </dl>

        {!saldoSuficiente && (
          <p className="checkout__error">
            Tu saldo no alcanza para esta compra. Recarga tu monedero o elige otro método de pago.
          </p>
        )}
        {error && <p className="checkout__error">{error}</p>}

        <div className="checkout__acciones">
          <Button variant="outline" type="button" onClick={() => setConfirmando(false)}>
            Volver
          </Button>
          {saldoSuficiente ? (
            <Button variant="lavender" type="button" onClick={pagar}>
              Confirmar pago
            </Button>
          ) : (
            <Button as={Link} to="/cuenta/monedero" variant="lavender">
              Recargar saldo
            </Button>
          )}
        </div>
      </div>
    );
  } else {
    principal = (
      <form className="checkout__form" onSubmit={handleSubmit}>
        <section className="checkout__section">
          <h2 className="checkout__section-title">Datos de entrega</h2>

          {logueado ? (
            <>
              <p className="checkout__logged-as">
                Comprando como <strong>{perfil.correo}</strong>
              </p>

              {direcciones.length > 0 && (
                <div className="checkout__radio-list">
                  {direcciones.map((d) => (
                    <label key={d.id} className={`checkout__radio ${direccionId === d.id ? "is-activa" : ""}`}>
                      <input type="radio" name="direccion" checked={direccionId === d.id} onChange={() => setDireccionId(d.id)} />
                      <span>
                        <strong>{d.alias}</strong> · {d.nombre}
                        <br />
                        <small>{d.direccion}</small>
                      </span>
                    </label>
                  ))}
                  <label className={`checkout__radio ${direccionId === "nueva" ? "is-activa" : ""}`}>
                    <input type="radio" name="direccion" checked={direccionId === "nueva"} onChange={() => setDireccionId("nueva")} />
                    <span>Usar otra dirección</span>
                  </label>
                </div>
              )}

              {direccionId === "nueva" && (
                <div className="checkout__campos">
                  <label>
                    Nombre completo *
                    <input type="text" name="nombre" required minLength={2} value={nueva.nombre} onChange={setCampoNueva} />
                  </label>
                  <label>
                    Dirección *
                    <input type="text" name="direccion" required minLength={5} placeholder="Calle, número, colonia, ciudad" value={nueva.direccion} onChange={setCampoNueva} />
                  </label>
                  <label>
                    Teléfono
                    <input type="tel" name="telefono" value={nueva.telefono} onChange={setCampoNueva} />
                  </label>
                  <label className="checkout__checkbox">
                    <input type="checkbox" checked={guardarDireccion} onChange={(e) => setGuardarDireccion(e.target.checked)} />
                    Guardar esta dirección en mi cuenta
                  </label>
                </div>
              )}
            </>
          ) : (
            <div className="checkout__campos">
              <label>
                Nombre completo *
                <input type="text" name="nombre" required minLength={2} value={form.nombre} onChange={setCampo} />
              </label>
              <label>
                Correo electrónico *
                <input type="email" name="correo" required value={form.correo} onChange={setCampo} />
              </label>
              <label>
                Teléfono *
                <input type="tel" name="telefono" required minLength={7} value={form.telefono} onChange={setCampo} />
              </label>
              <label>
                Dirección de entrega *
                <input type="text" name="direccion" required minLength={5} placeholder="Calle, número, colonia, ciudad" value={form.direccion} onChange={setCampo} />
              </label>

              <label className="checkout__checkbox">
                <input type="checkbox" checked={crearCuenta} onChange={(e) => setCrearCuenta(e.target.checked)} />
                Crear una cuenta con estos datos para futuras compras
              </label>

              {crearCuenta && (
                <>
                  <label>
                    Contraseña
                    <PasswordInput required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
                  </label>
                  <label>
                    Confirmar contraseña
                    <PasswordInput required minLength={6} value={confirmarPassword} onChange={(e) => setConfirmarPassword(e.target.value)} />
                  </label>
                </>
              )}
            </div>
          )}
        </section>

        <section className="checkout__section">
          <h2 className="checkout__section-title">Método de pago</h2>

          <div className="checkout__pagos">
            {METODOS.map(({ id, label, Icono }) => {
              const deshabilitado = id === "monedero" && !logueado;
              return (
                <label
                  key={id}
                  className={`checkout__pago ${metodo === id ? "is-activa" : ""} ${deshabilitado ? "is-disabled" : ""}`}
                >
                  <input type="radio" name="metodo" value={id} checked={metodo === id} disabled={deshabilitado} onChange={() => setMetodo(id)} />
                  <Icono size={20} stroke={1.5} />
                  <span className="checkout__pago-texto">
                    {label}
                    {id === "monedero" && (
                      <small>
                        {!logueado ? "Inicia sesión para usarlo" : saldo === null ? "Consultando saldo..." : `Saldo: ${moneda(saldo)}`}
                      </small>
                    )}
                  </span>
                </label>
              );
            })}
          </div>

          <p className="checkout__hint">Los pagos son una simulación: no se realiza ningún cargo real.</p>
        </section>

        {error && <p className="checkout__error">{error}</p>}

        <Button type="submit" variant="lavender" disabled={!cotizacion || cotizando}>
          {cotizacion ? `Pagar ${moneda(total)}` : "Calculando..."}
        </Button>
      </form>
    );
  }

  return (
    <section className="container checkout">
      <h1 className="checkout__title">Finalizar compra</h1>

      <div className="checkout__layout">
        <div className="checkout__main">{principal}</div>

        <aside className="checkout__summary">
          <h2>Tu pedido</h2>
          <ul className="checkout__items">
            {items.map(({ product, cantidad }) => (
              <li key={product.id}>
                <span>{cantidad}× {product.nombre}</span>
                <span>{moneda(product.precio * cantidad)}</span>
              </li>
            ))}
          </ul>
          <ResumenCotizacion cotizacion={cotizacion} cargando={cotizando} error={errorCotizacion} />
        </aside>
      </div>
    </section>
  );
}
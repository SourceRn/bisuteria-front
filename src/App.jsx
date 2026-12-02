import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { ClienteAuthProvider } from "./context/ClienteAuthContext";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import About from "./pages/About";
import Favorites from "./pages/Favorites";
import Cuenta from "./pages/Cuenta";
import Restablecer from "./pages/Restablecer";
import CuentaLayout from "./pages/mi-cuenta/CuentaLayout";
import Perfil from "./pages/mi-cuenta/Perfil";
import Datos from "./pages/mi-cuenta/Datos";
import Direcciones from "./pages/mi-cuenta/Direcciones";
import Pedidos from "./pages/mi-cuenta/Pedidos";
import PedidoDetalle from "./pages/mi-cuenta/PedidoDetalle";
import Monedero from "./pages/mi-cuenta/Monedero";
import Tickets from "./pages/mi-cuenta/Tickets";
import TicketDetalle from "./pages/mi-cuenta/TicketDetalle";

// ClienteAuthProvider va por fuera: carrito y favoritos leen la sesion del cliente
export default function App() {
  return (
    <ClienteAuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/tienda" element={<Shop />} />
                <Route path="/producto/:id" element={<ProductDetail />} />
                <Route path="/carrito" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/nosotros" element={<About />} />
                <Route path="/favoritos" element={<Favorites />} />
                <Route path="/restablecer" element={<Restablecer />} />

                <Route path="/cuenta">
                  <Route index element={<Cuenta />} />
                  <Route element={<CuentaLayout />}>
                    <Route path="perfil" element={<Perfil />} />
                    <Route path="datos" element={<Datos />} />
                    <Route path="direcciones" element={<Direcciones />} />
                    <Route path="pedidos" element={<Pedidos />} />
                    <Route path="pedidos/:id" element={<PedidoDetalle />} />
                    <Route path="monedero" element={<Monedero />} />
                    <Route path="tickets" element={<Tickets />} />
                    <Route path="tickets/:id" element={<TicketDetalle />} />
                  </Route>
                </Route>
              </Routes>
            </Layout>
          </BrowserRouter>
        </FavoritesProvider>
      </CartProvider>
    </ClienteAuthProvider>
  );
}
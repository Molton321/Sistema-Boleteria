import { useEffect, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { BarraReloj } from './componentes/BarraReloj';
import { CarteleraEventos } from './paginas/comprador/CarteleraEventos';
import { FormularioReserva } from './paginas/comprador/FormularioReserva';
import { PagoYBoletas } from './paginas/comprador/PagoYBoletas';
import { PasarelaSimulada } from './paginas/comprador/PasarelaSimulada';
import { LoginOrganizador } from './paginas/organizador/LoginOrganizador';
import { consultarSaludApi, EstadoSaludApi } from './servicios/api';

export function App() {
  const [salud, setSalud] = useState<EstadoSaludApi | null>(null);
  const [errorSalud, setErrorSalud] = useState<string | null>(null);

  useEffect(() => {
    consultarSaludApi()
      .then(setSalud)
      .catch((err: unknown) => {
        setErrorSalud(err instanceof Error ? err.message : 'Sin conexión con la API');
      });
  }, []);

  return (
    <BrowserRouter>
      <BarraReloj />
      <div className="contenedor">
        <header className="encabezado">
          <Link to="/" className="marca">
            <span className="marca__emblema" aria-hidden="true">
              ✦
            </span>
            <span className="marca__texto">
              <span className="marca__lema">Eventos culturales</span>
              <h1 className="marca__titulo">Boletería Cultural Universitaria</h1>
            </span>
          </Link>
          <nav className="navegacion" aria-label="Navegación principal">
            <NavLink to="/" end>
              Cartelera (Comprador)
            </NavLink>
            <NavLink to="/reservar">Reservar Boletas</NavLink>
            <NavLink to="/pago">Pagar reserva</NavLink>
            <NavLink to="/organizador">Administración (Organizador)</NavLink>
          </nav>
        </header>

        <main>
          <Routes>
            <Route path="/" element={<CarteleraEventos />} />
            <Route path="/reservar" element={<FormularioReserva />} />
            <Route path="/pago" element={<PagoYBoletas />} />
            <Route path="/reservas/:reservaId/pago" element={<PagoYBoletas />} />
            <Route path="/pasarela-simulada" element={<PasarelaSimulada />} />
            <Route path="/organizador" element={<LoginOrganizador />} />
          </Routes>
        </main>

        <footer className="pie">
          {salud ? (
            <>
              <span className="pie__chip">
                API: <strong>{salud.estado}</strong>
              </span>
              <span className="pie__chip">
                BD: <strong>{salud.baseDatos}</strong>
              </span>
              <span className="pie__chip">
                Reloj: <strong>{salud.clockMode}</strong>
              </span>
              <span className="pie__chip">
                Pasarela: <strong>{salud.paymentGateway}</strong>
              </span>
              <span className="pie__chip">
                Mensajería: <strong>{salud.messagingProvider}</strong>
              </span>
            </>
          ) : (
            <span>Estado API: {errorSalud ?? 'Verificando conexión...'}</span>
          )}
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;

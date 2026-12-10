import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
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
          <h1>Boletería Cultural Universitaria</h1>
          <nav className="navegacion">
            <Link to="/">Cartelera (Comprador)</Link>
            <Link to="/reservar">Reservar Boletas</Link>
            <Link to="/pago">Pagar reserva</Link>
            <Link to="/organizador">Administración (Organizador)</Link>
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
            <span>
              API: <strong>{salud.estado}</strong> · BD: <strong>{salud.baseDatos}</strong> ·
              Reloj: <strong>{salud.clockMode}</strong> · Pasarela:{' '}
              <strong>{salud.paymentGateway}</strong> · Mensajería:{' '}
              <strong>{salud.messagingProvider}</strong>
            </span>
          ) : (
            <span>Estado API: {errorSalud ?? 'Verificando conexión...'}</span>
          )}
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;

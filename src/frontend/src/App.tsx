import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { BarraReloj } from './componentes/BarraReloj';
import { PagoYBoletas } from './paginas/comprador/PagoYBoletas';
import { consultarSaludApi, EstadoSaludApi } from './servicios/api';

function VistaBase({ titulo, descripcion }: { titulo: string; descripcion: string }) {
  return (
    <section className="tarjeta">
      <h2>{titulo}</h2>
      <p>{descripcion}</p>
    </section>
  );
}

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
            <Link to="/pago">Pagar reserva</Link>
            <Link to="/organizador">Administración (Organizador)</Link>
          </nav>
        </header>

        <main>
          <Routes>
            <Route
              path="/"
              element={
                <VistaBase
                  titulo="Cartelera de Eventos Culturales"
                  descripcion="Entorno base listo. Las pantallas de cartelera, reserva y pago se conectarán aquí en Iteración 1."
                />
              }
            />
            <Route path="/pago" element={<PagoYBoletas />} />
            <Route path="/reservas/:reservaId/pago" element={<PagoYBoletas />} />
            <Route
              path="/organizador"
              element={
                <VistaBase
                  titulo="Panel de Organizador"
                  descripcion="Entorno base listo. El inicio de sesión JWT y la gestión de eventos se conectarán aquí en Iteración 1."
                />
              }
            />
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

import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>Ti sei perso?</h1>
      <p>Questa pagina non esiste. Dalla home trovi tutto il catalogo.</p>
      <Link className="btn primary" to="/">Home Netflix</Link>
    </main>
  );
}

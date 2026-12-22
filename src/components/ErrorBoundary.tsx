import { Component, type ReactNode } from 'react';

/** Al posto di una pagina bianca: messaggio e ripristino dei dati salvati. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  reset = () => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('nf-') || key.startsWith('netflix-'))
      .forEach((key) => localStorage.removeItem(key));
    window.location.hash = '#/';
    window.location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="not-found">
        <h1>Qualcosa è andato storto</h1>
        <p>Ricarica la pagina. Se l'errore resta, cancella i dati salvati in questo browser.</p>
        <div className="buttons">
          <button className="btn primary" onClick={() => window.location.reload()}>Ricarica</button>
          <button className="btn" onClick={this.reset}>Cancella i dati salvati</button>
        </div>
      </main>
    );
  }
}

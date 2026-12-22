import { useNavigate } from 'react-router-dom';
import { originals } from '../lib/catalog';

const FAQ = [
  ['Che cos\'è questo sito?', 'Un progetto didattico che riproduce l\'interfaccia di Netflix. Non è Netflix e non è affiliato.'],
  ['Quanto costa?', 'Niente. Non ci sono abbonamenti né pagamenti.'],
  ['Devo registrarmi?', 'No. Non si chiedono email né password: scegli un profilo ed entri.'],
  ['Cosa posso guardare?', 'I film liberi di Blender si guardano per intero. Per gli altri titoli il player mostra un filmato dimostrativo, Big Buck Bunny.'],
];

export default function Welcome() {
  const navigate = useNavigate();
  return (
    <main className="welcome">
      <header>
        <div className="wall" aria-hidden="true">
          {[...originals, ...originals].slice(0, 72).map((t, i) => <img key={i} src={t.poster} alt="" loading="lazy" />)}
        </div>
        <span className="logo">NETFLIX</span>
        <div>
          <h1>Film, serie TV e tanto altro</h1>
          <p>Clone didattico dell'interfaccia di Netflix.</p>
          <button className="start" onClick={() => navigate('/')}>Entra nella demo ›</button>
        </div>
      </header>
      <section>
        <h2>Domande frequenti</h2>
        {FAQ.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    </main>
  );
}

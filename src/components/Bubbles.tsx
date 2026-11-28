import Beer from './Beer';

// Bollicine leggere che salgono dietro tutta la pagina.
export default function Bubbles() {
  return <Beer liquid={false} density={0.5} className="page-fizz" />;
}

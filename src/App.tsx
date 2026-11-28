import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { api } from './lib/api';
import { ROLE_LABEL, isAdmin } from './lib/types';
import Login from './components/Login';
import CalendarView from './components/CalendarView';
import Leaderboard from './components/Leaderboard';
import AddBar from './components/AddBar';
import AdminPanel from './components/AdminPanel';
import BarDetail from './components/BarDetail';
import Sticker from './components/Sticker';
import AccountModal from './components/AccountModal';
import HowToVote from './components/HowToVote';

type Tab = 'calendario' | 'classifica' | 'regole' | 'admin';

const TABS: { key: Tab; label: string }[] = [
  { key: 'calendario', label: 'Calendario' },
  { key: 'classifica', label: 'Classifica' },
  { key: 'regole', label: 'Come si vota' },
  { key: 'admin', label: 'Gestione' },
];

function Shell() {
  const { me, loading, error, setError } = useStore();
  const [tab, setTab] = useState<Tab>('calendario');
  const [openBar, setOpenBar] = useState<string | null>(null);
  const [account, setAccount] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) return <div className="pour-screen" aria-label="Caricamento"><div className="pour" /></div>;
  if (!me) return <Login />;

  const tabs = TABS.filter((t) => t.key !== 'admin' || isAdmin(me.role));

  return (
    <>
      <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
        <button className="brand" onClick={() => go('calendario')} aria-label="Il Giovedì di Max">
          <span className="logo" aria-hidden>
            <span className="logo-il">Il</span>
            Gi<Sticker kind="greencap" size={40} className="logo-cap" cut={false} />vedì di Max
          </span>
        </button>
        <nav className="tabs">
          {tabs.map((t, i) => (
            <button key={t.key} className={tab === t.key ? 'on' : ''} onClick={() => go(t.key)}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="who">
          <button className="who-name" onClick={() => setAccount(true)} title="Profilo e password">
            <span className="avatar">{me.name.slice(0, 1).toUpperCase()}</span>
            <span className="who-text">
              <span className="who-label">{me.name}</span>
              <span className="who-role">{ROLE_LABEL[me.role]}</span>
            </span>
          </button>
          <button className="btn sm" onClick={() => api.signOut()}>Esci</button>
        </div>
      </header>

      {api.mode === 'demo' && (
        <div className="demo-note">
          Modalità demo: i dati restano solo in questo browser.{' '}
          <button className="link" onClick={() => api.signOut()}>Cambia utente</button>
        </div>
      )}
      {error && (
        <div className="toast" role="alert" onClick={() => setError(null)}>
          {error} <span aria-hidden>✕</span>
        </div>
      )}

      <main className="page" key={tab}>
        {tab === 'calendario' && (
          <>
            <CalendarView onOpen={setOpenBar} before={<AddBar />} />
          </>
        )}
        {tab === 'classifica' && <Leaderboard onOpen={setOpenBar} />}
        {tab === 'regole' && <HowToVote />}
        {tab === 'admin' && isAdmin(me.role) && (
          <section className="band sec-cream">
            <div className="wrap">
              <h2 className="mega page-title">Gestione</h2>
              <AdminPanel onOpen={setOpenBar} />
            </div>
          </section>
        )}
      </main>

      {account && <AccountModal onClose={() => setAccount(false)} />}
      {openBar && <BarDetail barId={openBar} onClose={() => setOpenBar(null)} />}
      <footer className="band sec-blue footer">
        <div className="wrap">
          <p className="mega footer-big">
            Il Bar Bruto chiude, <em>il Giovedì di Max no.</em> Cambiano i banconi, <em>resta la compagnia.</em>
          </p>
          <Sticker kind="mug" size={96} className="st st-foot-a" drag />
          <Sticker kind="heart" size={70} className="st st-foot-b" drag />
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

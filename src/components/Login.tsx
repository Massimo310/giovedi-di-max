import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';
import { ROLE_DESC, ROLE_LABEL } from '../lib/types';
import { useStore } from '../store';
import Sticker from './Sticker';
import { InlineMug, PixelSteps, PixelTrail } from './Fx';

export default function Login() {
  const { run, error } = useStore();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [demoUsers, setDemoUsers] = useState<Profile[]>([]);

  useEffect(() => {
    if (api.mode === 'demo') api.listProfiles().then(setDemoUsers);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // easter egg: chi scrive letteralmente «Nome» e «Cognome»
    if (login.trim() === 'Nome' && password === 'Cognome') {
      window.alert('Ma tutto bene? Devi mettere il tuo nome e il tuo cognome.');
      return;
    }
    run(() => api.signIn(login, password));
  };

  return (
    <div className="login sec-green">
      <PixelTrail color="#1f8a48" />
      <PixelSteps className="ps-login" />
      <div className="login-head">
        <p className="kicker"><span className="dot" /> Ogni giovedì un bar nuovo.</p>
        <h1 className="mega neon login-title">
          <span className="nowrap-line">Il Giovedì</span>{' '}
          <span className="nowrap-line"><InlineMug /> di Max</span>
          <Sticker kind="smile" size={104} className="st st-login-a" drag />
          <Sticker kind="cap" size={84} className="st st-login-b" drag />
          <Sticker kind="hop" size={80} className="st st-login-c" drag />
        </h1>
        <p className="login-tag">Voi votate, la schiuma decide.</p>
      </div>
      <div className="login-card card">
        {api.mode === 'demo' ? (
          <>
            <h3>Prova come…</h3>
            <div className="demo-users">
              {demoUsers.map((u) => (
                <button key={u.id} className="demo-user" onClick={() => run(() => api.demoLogin!(u.id))}>
                  <strong>{u.name}</strong>
                  <span className={`badge role-${u.role}`}>{ROLE_LABEL[u.role]}</span>
                  <small>{ROLE_DESC[u.role]}</small>
                </button>
              ))}
            </div>
            <button className="link" onClick={() => run(() => api.demoReset!()).then(() => api.listProfiles().then(setDemoUsers))}>
              Ripristina dati demo
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="form">
            <label>
              Nome utente
              <input value={login} onChange={(e) => setLogin(e.target.value)} required autoComplete="username" autoCapitalize="none" />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </label>
            <button className="btn primary">Entra</button>
            <p className="muted small">Non hai un account? Chiedi a Max: gli account li crea lui.</p>
          </form>
        )}
        {error && <p className="err">{error}</p>}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';
import { ROLE_DESC, ROLE_LABEL } from '../lib/types';
import { useStore } from '../store';
import Beer from './Beer';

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
    run(() => api.signIn(login, password));
  };

  return (
    <div className="login">
      <Beer level={0.56} foam={64} density={1.4} pour className="login-beer" />
      <div className="login-title">
        <span className="eyebrow">Ogni giovedì un bar nuovo.</span>
        <h1 className="logo-giant">
          <span className="word" style={{ ['--d' as string]: '.15s' }}><span>Il Giovedì</span></span>
          <span className="word" style={{ ['--d' as string]: '.3s' }}><span><em>di</em> Max</span></span>
        </h1>
      </div>
      <div className="login-card card">
        <p className="login-tag">Voi votate, <em>la schiuma decide.</em></p>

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

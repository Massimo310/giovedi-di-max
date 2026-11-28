import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';
import { ROLE_DESC, ROLE_LABEL } from '../lib/types';
import { useStore } from '../store';
import Glass from './Glass';
import { Lockup } from './Ornaments';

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
      <div className="login-poster">
        <Lockup
          as="h1"
          className="login-lockup"
          fine={['Ogni giovedì', 'un bar nuovo']}
          title={<>Il Giovedì di Max</>}
          sub="Voi votate, la schiuma decide."
        />
        <div className="login-art">
          <svg className="orbs" viewBox="0 0 400 400" aria-hidden>
            {[[300, 90, 70], [80, 250, 60], [330, 300, 90], [200, 360, 40], [60, 90, 26], [370, 190, 22]].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="url(#fade-orb)" filter="url(#stip-mid)" />
            ))}
          </svg>
          <Glass tone="light" className="login-glass" />
        </div>
      </div>
      <div className="login-card card dark">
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

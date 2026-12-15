import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

function Login() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Login failed.');

      saveSession(data.token, { id: data.userId, username: data.username });
      setLoginSuccess(true);

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => navigate('/Home', { replace: true }), reduceMotion ? 0 : 620);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      {loginSuccess && (
        <div className="pixel-transition" role="status" aria-live="polite" aria-label="Login successful">
          <div className="pixel-transition__grid" aria-hidden="true" />
          <span>LOADING</span>
        </div>
      )}
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Log in</h1>
        <input
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <p>No account? <Link to="/signup">Sign up</Link></p>
      </form>
    </main>
  );
}

export default Login;

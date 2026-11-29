import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      const dest = user.role === 'admin' ? '/admin' : user.role === 'employee' ? '/employee' : '/student';
      navigate(dest);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-6 py-20 animate-fade-slide-up">
      <h1 className="font-display text-3xl mb-2 text-ink">Log in</h1>
      <p className="text-ink/60 text-sm mb-8">Welcome back.</p>

      {error && (
        <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-ink/70 mb-1">Email</label>
          <input
            type="email"
            required
            className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Password</label>
          <input
            type="password"
            required
            className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn-pop w-full py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:scale-100 focus-ring"
        >
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink/60">
        No account yet?{' '}
        <Link to="/register" className="text-signal underline underline-offset-2">
          Register
        </Link>
      </p>
    </div>
  );
}

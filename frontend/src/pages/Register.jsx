import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [form, setForm] = useState({
    name: '', email: '', password: '', linkedin: '', college: '', graduationYear: '', company: '', jobTitle: '', department: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = { ...form, role };
      const user = await register(payload);
      navigate(user.role === 'employee' ? '/employee' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-6 py-16 animate-fade-slide-up">
      <h1 className="font-display text-3xl mb-2 text-ink">Create an account</h1>
      <p className="text-ink/60 text-sm mb-6">Choose the role that fits you.</p>

      <div className="flex gap-2 mb-6">
        {['student', 'employee'].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`btn-pop flex-1 py-2 rounded-full border text-sm capitalize focus-ring ${
              role === r ? 'bg-ink text-paper border-ink' : 'border-line text-ink/70 hover:border-ink'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-ink/70 mb-1">Full name</label>
          <input required className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.name} onChange={update('name')} />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Email</label>
          <input type="email" required className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.email} onChange={update('email')} />
        </div>
                <div>
          <label className="block text-sm text-ink/70 mb-1">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              className="w-full border border-line rounded-lg px-3 py-2 pr-10 focus-ring bg-white transition-shadow focus:shadow-sm"
              value={form.password}
              onChange={update('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {showPassword ? (
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </>
                ) : (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm text-ink/70 mb-1">LinkedIn profile (optional)</label>
          <input className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" placeholder="linkedin.com/in/your-name" value={form.linkedin} onChange={update('linkedin')} />
          <p className="text-xs text-ink/40 mt-1">Only shared with the other person after a referral request is accepted.</p>
        </div>

        {role === 'student' ? (
          <>
            <div>
              <label className="block text-sm text-ink/70 mb-1">College / University</label>
              <input className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.college} onChange={update('college')} />
            </div>
            <div>
              <label className="block text-sm text-ink/70 mb-1">Graduation year</label>
              <input type="number" className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.graduationYear} onChange={update('graduationYear')} />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm text-ink/70 mb-1">Company</label>
              <input className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.company} onChange={update('company')} />
            </div>
            <div>
              <label className="block text-sm text-ink/70 mb-1">Job title</label>
              <input className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.jobTitle} onChange={update('jobTitle')} />
            </div>
            <div>
              <label className="block text-sm text-ink/70 mb-1">Department</label>
              <input className="w-full border border-line rounded-lg px-3 py-2 focus-ring bg-white transition-shadow focus:shadow-sm" value={form.department} onChange={update('department')} />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-pop w-full py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:scale-100 focus-ring"
        >
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink/60">
        Already have an account?{' '}
        <Link to="/login" className="text-signal underline underline-offset-2">
          Log in
        </Link>
      </p>
    </div>
  );
}

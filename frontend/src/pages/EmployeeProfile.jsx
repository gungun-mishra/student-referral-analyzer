import { useEffect, useState } from 'react';
import api from '../api/axios';

const inputCls = 'w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm';

export default function EmployeeProfile() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/profile/me').then((res) => {
      const u = res.data.user;
      setForm({ name: u.name || '', company: u.company || '', jobTitle: u.jobTitle || '', department: u.department || '', linkedin: u.linkedin || '' });
    });
  }, []);

  if (!form) return <p className="max-w-xl mx-auto px-6 py-14 text-ink/50 text-sm">Loading…</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(''); setError('');
    try {
      await api.put('/profile/me', form);
      setMsg('Saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-14 animate-fade-slide-up">
      <h1 className="font-display text-3xl text-ink mb-1">Your details</h1>
      <p className="text-ink/60 text-sm mb-8">Your email and LinkedIn are shown to a student only after you accept their referral request.</p>
      {msg && <div className="mb-4 text-sm text-signal border border-signal/30 bg-signal/5 rounded-lg px-3 py-2">{msg}</div>}
      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}
      <form onSubmit={save} className="border border-line rounded-2xl p-6 bg-white/60 space-y-4">
        <div><label className="block text-sm text-ink/70 mb-1">Name</label><input className={inputCls} value={form.name} onChange={set('name')} /></div>
        <div><label className="block text-sm text-ink/70 mb-1">Company</label><input className={inputCls} value={form.company} onChange={set('company')} /></div>
        <div><label className="block text-sm text-ink/70 mb-1">Job title</label><input className={inputCls} value={form.jobTitle} onChange={set('jobTitle')} /></div>
        <div><label className="block text-sm text-ink/70 mb-1">Department</label><input className={inputCls} value={form.department} onChange={set('department')} /></div>
        <div><label className="block text-sm text-ink/70 mb-1">LinkedIn profile URL</label>
          <input className={inputCls} placeholder="linkedin.com/in/your-name" value={form.linkedin} onChange={set('linkedin')} /></div>
        <button type="submit" disabled={saving} className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 disabled:opacity-50 focus-ring">{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}

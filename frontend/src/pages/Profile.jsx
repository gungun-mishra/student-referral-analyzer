import { useEffect, useState } from 'react';
import api from '../api/axios';

const inputCls = 'w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm';

export default function Profile() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/profile/me').then((res) => {
      const u = res.data.user;
      setForm({
        headline: u.headline || '', linkedin: u.linkedin || '', college: u.college || '', degree: u.degree || '', branch: u.branch || '',
        graduationYear: u.graduationYear || '', cgpa: u.cgpa || '', experienceYears: u.experienceYears || 0,
        skills: (u.skills || []).join(', '), certifications: (u.certifications || []).join(', '),
        projects: (u.projects || []).map((p) => ({ ...p, tech: (p.tech || []).join(', ') })),
        internships: u.internships || [],
      });
    });
  }, []);

  if (!form) return <p className="max-w-3xl mx-auto px-6 py-14 text-ink/50 text-sm">Loading…</p>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setItem = (key, i, field, value) =>
    setForm({ ...form, [key]: form[key].map((it, idx) => (idx === i ? { ...it, [field]: value } : it)) });
  const removeItem = (key, i) => setForm({ ...form, [key]: form[key].filter((_, idx) => idx !== i) });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(''); setError('');
    try {
      await api.put('/profile/me', form);
      setMsg('Profile saved. Your job match scores will use it right away.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-14 animate-fade-slide-up">
      <h1 className="font-display text-3xl text-ink mb-1">Your profile</h1>
      <p className="text-ink/60 text-sm mb-8">Employees see this next to your resume, and it drives your job match scores.</p>
      {msg && <div className="mb-4 text-sm text-signal border border-signal/30 bg-signal/5 rounded-lg px-3 py-2">{msg}</div>}
      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      <form onSubmit={save} className="space-y-6">
        <div className="border border-line rounded-2xl p-6 bg-white/60 space-y-4">
          <div><label className="block text-sm text-ink/70 mb-1">Headline</label>
            <input className={inputCls} placeholder="e.g. Final-year CS student, full-stack" value={form.headline} onChange={set('headline')} /></div>
          <div><label className="block text-sm text-ink/70 mb-1">LinkedIn profile URL</label>
            <input className={inputCls} placeholder="linkedin.com/in/your-name" value={form.linkedin} onChange={set('linkedin')} />
            <p className="text-xs text-ink/40 mt-1">Employees see your email and LinkedIn only after they accept your request.</p></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-sm text-ink/70 mb-1">College</label><input className={inputCls} value={form.college} onChange={set('college')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Degree</label><input className={inputCls} value={form.degree} onChange={set('degree')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Branch</label><input className={inputCls} value={form.branch} onChange={set('branch')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Graduation year</label><input type="number" className={inputCls} value={form.graduationYear} onChange={set('graduationYear')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">CGPA</label><input type="number" step="0.01" className={inputCls} value={form.cgpa} onChange={set('cgpa')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Years of experience</label><input type="number" step="0.5" className={inputCls} value={form.experienceYears} onChange={set('experienceYears')} /></div>
          </div>
        </div>

        <div className="border border-line rounded-2xl p-6 bg-white/60 space-y-4">
          <div><label className="block text-sm text-ink/70 mb-1">Technical skills (comma separated)</label>
            <input className={inputCls} placeholder="React, Node.js, MongoDB, Python" value={form.skills} onChange={set('skills')} /></div>
          <div><label className="block text-sm text-ink/70 mb-1">Certifications (comma separated)</label>
            <input className={inputCls} value={form.certifications} onChange={set('certifications')} /></div>
        </div>

        <div className="border border-line rounded-2xl p-6 bg-white/60 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-ink">Projects</p>
            <button type="button" onClick={() => setForm({ ...form, projects: [...form.projects, { title: '', description: '', tech: '' }] })} className="btn-pop text-sm text-signal">+ Add project</button>
          </div>
          {form.projects.length === 0 && <p className="text-sm text-ink/50">No projects yet. Projects are the strongest proof of a skill.</p>}
          {form.projects.map((p, i) => (
            <div key={i} className="border border-line rounded-xl p-4 space-y-2 bg-white/60">
              <input className={inputCls} placeholder="Project title" value={p.title} onChange={(e) => setItem('projects', i, 'title', e.target.value)} />
              <textarea rows={2} className={inputCls} placeholder="What did you build and what was the outcome?" value={p.description || ''} onChange={(e) => setItem('projects', i, 'description', e.target.value)} />
              <input className={inputCls} placeholder="Tech used (comma separated)" value={p.tech} onChange={(e) => setItem('projects', i, 'tech', e.target.value)} />
              <button type="button" onClick={() => removeItem('projects', i)} className="text-xs text-clay underline underline-offset-2">Remove</button>
            </div>
          ))}
        </div>

        <div className="border border-line rounded-2xl p-6 bg-white/60 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-ink">Internships</p>
            <button type="button" onClick={() => setForm({ ...form, internships: [...form.internships, { company: '', role: '', duration: '' }] })} className="btn-pop text-sm text-signal">+ Add internship</button>
          </div>
          {form.internships.length === 0 && <p className="text-sm text-ink/50">No internships added.</p>}
          {form.internships.map((it, i) => (
            <div key={i} className="grid sm:grid-cols-[1fr,1fr,1fr,auto] gap-2 items-center">
              <input className={inputCls} placeholder="Company" value={it.company || ''} onChange={(e) => setItem('internships', i, 'company', e.target.value)} />
              <input className={inputCls} placeholder="Role" value={it.role || ''} onChange={(e) => setItem('internships', i, 'role', e.target.value)} />
              <input className={inputCls} placeholder="Duration" value={it.duration || ''} onChange={(e) => setItem('internships', i, 'duration', e.target.value)} />
              <button type="button" onClick={() => removeItem('internships', i)} className="text-xs text-clay underline underline-offset-2">Remove</button>
            </div>
          ))}
        </div>

        <button type="submit" disabled={saving} className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 disabled:opacity-50 focus-ring">
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}

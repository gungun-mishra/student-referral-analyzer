import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const inputCls = 'w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm';

export default function EmployeeJobs() {
  const { user } = useAuth();
  const empty = { company: user.company || '', title: '', skills: '', minExperience: 0, description: '', location: '', deadline: '', applyLink: '' };
  const [form, setForm] = useState(empty);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/jobs/mine').then((res) => setJobs(res.data.jobs)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/jobs', form);
      setForm(empty); setShowForm(false); load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create job');
    }
  };

  const toggle = async (job) => { await api.patch(`/jobs/${job._id}`, { isActive: !job.isActive }); load(); };
  const remove = async (job) => {
    if (!confirm(`Delete "${job.title}"?`)) return;
    await api.delete(`/jobs/${job._id}`); load();
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl text-ink mb-1">Job openings</h1>
          <p className="text-ink/60 text-sm">Post a role and see which students match it best.</p>
        </div>
        <button onClick={() => setShowForm((s) => !s)} className="btn-pop px-5 py-2 rounded-full bg-signal text-paper hover:bg-signal/90 text-sm focus-ring">
          {showForm ? 'Close' : '+ New opening'}
        </button>
      </div>

      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      {showForm && (
        <form onSubmit={submit} className="border border-line rounded-2xl p-6 bg-white/60 mb-8 space-y-4 animate-fade-slide-up">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-sm text-ink/70 mb-1">Job title</label><input required className={inputCls} value={form.title} onChange={set('title')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Company</label><input required className={inputCls} value={form.company} onChange={set('company')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Location</label><input className={inputCls} value={form.location} onChange={set('location')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Min. experience (years)</label><input type="number" step="0.5" min="0" className={inputCls} value={form.minExperience} onChange={set('minExperience')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Application deadline</label><input type="date" className={inputCls} value={form.deadline} onChange={set('deadline')} /></div>
            <div><label className="block text-sm text-ink/70 mb-1">Application link</label><input className={inputCls} value={form.applyLink} onChange={set('applyLink')} /></div>
          </div>
          <div><label className="block text-sm text-ink/70 mb-1">Required technical skills (comma separated)</label>
            <input required className={inputCls} placeholder="React, Node.js, MongoDB" value={form.skills} onChange={set('skills')} /></div>
          <div><label className="block text-sm text-ink/70 mb-1">Job description</label>
            <textarea rows={4} className={inputCls} value={form.description} onChange={set('description')} /></div>
          <button type="submit" className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring">Publish opening</button>
        </form>
      )}

      {loading ? <p className="text-ink/50 text-sm">Loading…</p> : jobs.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">No openings yet</p>
          <p className="text-ink/50 text-sm mt-1">Post your first role to start discovering matching candidates.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j._id} className={`card-lift border border-line rounded-2xl p-5 bg-white/50 ${j.isActive && !(j.deadline && new Date(j.deadline) < new Date()) ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-ink font-medium">{j.title} <span className="text-ink/40 font-normal">· {j.company}</span></p>
                  <p className="text-sm text-ink/60">{j.skills.join(', ')}{j.location ? ` · ${j.location}` : ''}</p>
                </div>
                {(() => {
                  const expired = j.isActive && j.deadline && new Date(j.deadline) < new Date();
                  const label = !j.isActive ? 'Closed' : expired ? 'Expired' : 'Open';
                  const cls = label === 'Open' ? 'bg-signal/15 text-signal' : label === 'Expired' ? 'bg-clay/15 text-clay' : 'bg-line text-ink/60';
                  return <span className={`text-xs px-3 py-1 rounded-full ${cls}`}>{label}</span>;
                })()}
              </div>
              <div className="mt-4 flex items-center gap-4 text-sm">
                <Link to={`/employee/jobs/${j._id}/candidates`} className="btn-pop px-4 py-1.5 rounded-full bg-ink text-paper hover:bg-ink/90 focus-ring">Find candidates →</Link>
                <button onClick={() => toggle(j)} className="text-ink/60 hover:text-ink underline underline-offset-2">{j.isActive ? 'Close' : 'Reopen'}</button>
                <button onClick={() => remove(j)} className="text-clay underline underline-offset-2">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

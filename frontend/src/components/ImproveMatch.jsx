import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const TAGS = {
  list_on_profile: 'On your resume',
  missing_skill: 'Not shown anywhere',
  show_in_project: 'Needs proof',
  experience: 'Experience',
  profile: 'Profile',
};

// "What would raise my match for THIS job?" plus an AI-tailored resume for it.
// The points come from the same scoring the employer sees; the AI only rewrites what the resume already says.
export default function ImproveMatch({ jobId, onProfileChanged }) {
  const [gap, setGap] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [tailored, setTailored] = useState(null);
  const [text, setText] = useState('');

  const loadGap = () =>
    api.get(`/jobs/${jobId}/gap`).then((res) => setGap(res.data)).catch((e) => setError(e.response?.data?.message || 'Could not load this report.'));
  useEffect(() => { loadGap(); }, [jobId]);

  const addToProfile = async (skill) => {
    setBusy(`add:${skill}`); setError('');
    try {
      const me = await api.get('/profile/me');
      const current = me.data.user.skills || [];
      await api.put('/profile/me', { skills: [...current, skill] });
      await loadGap();
      onProfileChanged?.();
    } catch (e) {
      setError(e.response?.data?.message || 'Could not update your profile.');
    } finally {
      setBusy('');
    }
  };

  const tailor = async () => {
    setBusy('tailor'); setError(''); setTailored(null);
    try {
      const res = await api.post(`/jobs/${jobId}/tailor`);
      setTailored(res.data);
      setText(res.data.tailoredText);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not tailor the resume.');
    } finally {
      setBusy('');
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-for-${(tailored?.job?.title || 'job').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!gap) return <p className="mt-4 text-sm text-ink/50">{error || 'Working out what would raise your match…'}</p>;

  return (
    <div className="mt-4 pt-4 border-t border-line text-sm text-ink/70 animate-fade-slide-up">
      <p className="text-ink font-medium">
        Match now {gap.score}%{gap.potential > gap.score ? <> · up to <span className="text-signal">{gap.potential}%</span> if you genuinely do the steps below</> : null}
      </p>
      <p className="text-xs text-ink/50 mt-1">Points use the same scoring employers see. Only add skills you really have.</p>

      {!gap.hasResume && (
        <p className="mt-3 text-clay">Upload a resume on your <Link to="/student" className="underline underline-offset-2">dashboard</Link> first, then you can tailor it.</p>
      )}

      {gap.actions.length === 0 ? (
        <p className="mt-3">Nothing big is holding this match back. You are already a strong fit on paper.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {gap.actions.map((a, i) => (
            <li key={i} className="flex items-start justify-between gap-3 border border-line rounded-xl px-3 py-2 bg-white/60">
              <div>
                <p><span className="text-[11px] uppercase tracking-wide text-ink/40 mr-2">{TAGS[a.type]}</span>{a.text}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="font-display text-signal">+{a.points}</span>
                {a.type === 'list_on_profile' && (
                  <button onClick={() => addToProfile(a.skill)} disabled={!!busy} className="text-xs text-signal underline underline-offset-2 disabled:opacity-50">
                    {busy === `add:${a.skill}` ? 'Adding…' : 'Add to profile'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && <div className="mt-3 text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      <div className="mt-4">
        {!tailored ? (
          <button onClick={tailor} disabled={!gap.hasResume || busy === 'tailor'} className="btn-pop px-5 py-2 rounded-full bg-ink text-paper hover:bg-ink/90 disabled:opacity-50 focus-ring">
            {busy === 'tailor' ? 'Rewriting your resume for this job…' : 'Write a tailored resume for this job →'}
          </button>
        ) : (
          <div className="animate-fade-slide-up">
            <div className="flex items-center justify-between mb-2">
              <p className="text-ink font-medium">Resume tailored for {tailored.job.title}</p>
              <div className="flex gap-3">
                <button onClick={() => navigator.clipboard.writeText(text)} className="text-signal underline underline-offset-2">Copy</button>
                <button onClick={download} className="text-signal underline underline-offset-2">Download .txt</button>
              </div>
            </div>
            {tailored.keyChanges.length > 0 && (
              <ul className="text-xs text-ink/60 mb-2 space-y-0.5">{tailored.keyChanges.map((c, i) => <li key={i}>— {c}</li>)}</ul>
            )}
            {tailored.notInResume.length > 0 && (
              <p className="text-xs border border-clay/30 bg-clay/5 rounded-lg px-3 py-2 mb-2">
                Not added because your resume does not show them: <b>{tailored.notInResume.join(', ')}</b>. Add them only if you really have them.
              </p>
            )}
            <p className="text-xs text-ink/50 mb-2">Bracketed text like [X%] means the AI had no real number. Fill in your own before you send this anywhere. Edit freely below.</p>
            <textarea className="w-full h-80 border border-line rounded-lg px-3 py-2 text-sm bg-white focus-ring font-mono" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        )}
      </div>
    </div>
  );
}

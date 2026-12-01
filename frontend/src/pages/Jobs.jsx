import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import MatchBadge from '../components/MatchBadge';
import ImproveMatch from '../components/ImproveMatch';

export default function Jobs() {
  const [items, setItems] = useState([]);
  const [hasResume, setHasResume] = useState(true);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [improve, setImprove] = useState(null);

  const load = () =>
    api.get('/jobs').then((res) => { setItems(res.data.jobs); setHasResume(res.data.hasResume); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Jobs matched to you</h1>
      <p className="text-ink/60 text-sm mb-6">Openings posted by employees, ranked by how well your profile and resume fit.</p>

      {!hasResume && (
        <div className="mb-6 border border-clay/30 bg-clay/5 rounded-xl px-4 py-3 text-sm text-ink/70">
          Upload a resume and fill in your <Link to="/profile" className="text-signal underline underline-offset-2">profile</Link> to get accurate match scores.
        </div>
      )}

      {loading ? <p className="text-ink/50 text-sm">Loading…</p> : items.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">No open jobs yet</p>
          <p className="text-ink/50 text-sm mt-1">When employees post openings, they will show up here ranked for you.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(({ job, match }) => (
            <div key={job._id} className="card-lift border border-line rounded-2xl p-5 bg-white/50">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-ink font-medium">{job.title}</p>
                  <p className="text-sm text-ink/60">{job.company}{job.location ? ` · ${job.location}` : ''}{job.deadline ? ` · apply by ${new Date(job.deadline).toLocaleDateString()}` : ''}</p>
                </div>
                <MatchBadge match={match} />
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {job.skills.map((s) => {
                  const ok = match.matchedSkills.includes(s);
                  return <span key={s} className={`text-xs px-2 py-0.5 rounded-full border ${ok ? 'border-signal/40 text-signal bg-signal/5' : 'border-line text-ink/50'}`}>{s}</span>;
                })}
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm">
                <button onClick={() => setOpen(open === job._id ? null : job._id)} className="text-ink/60 hover:text-ink underline underline-offset-2">
                  {open === job._id ? 'Hide details' : 'Why this score?'}
                </button>
                <button onClick={() => setImprove(improve === job._id ? null : job._id)} className="text-signal underline underline-offset-2">
                  {improve === job._id ? 'Hide' : 'Improve my match'}
                </button>
                <Link to={`/referrals?jobId=${job._id}`} className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring">Request referral</Link>
                {job.applyLink && <a href={job.applyLink} target="_blank" rel="noreferrer" className="text-ink/60 hover:text-ink underline underline-offset-2">Apply link</a>}
              </div>

              {improve === job._id && <ImproveMatch jobId={job._id} onProfileChanged={load} />}

              {open === job._id && (
                <div className="mt-4 pt-4 border-t border-line text-sm text-ink/70 animate-fade-slide-up">
                  {job.description && <p className="mb-3">{job.description}</p>}
                  <p>Skills {match.breakdown.skills}/60 · Evidence {match.breakdown.evidence}/15 · Experience {match.breakdown.experience}/15 · Profile {match.breakdown.profile}/10</p>
                  {match.missingSkills.length > 0 && <p className="mt-2">Missing: <span className="text-clay">{match.missingSkills.join(', ')}</span></p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

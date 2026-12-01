import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import MatchBadge from '../components/MatchBadge';
import ReadinessPanel from '../components/ReadinessPanel';
import ContactReveal from '../components/ContactReveal';
import StatusTracker from '../components/StatusTracker';
import { STYLES, NEXT, ACTION_LABELS, ACTION_STYLE, statusLabel } from '../utils/status';

const TABS = ['all', 'high', 'medium', 'low', 'incomplete', 'nojob'];
const TAB_HINT = {
  all: 'Every request, best matches first.',
  high: 'Strong fit for the job. Review these first.',
  medium: 'Decent fit, worth a look.',
  low: 'Weak fit for this role.',
  incomplete: 'Profile or resume missing, so they cannot be scored yet.',
  nojob: 'General requests with no opening attached. Judge these by readiness and profile.',
};

export default function SmartInbox() {
  const [referrals, setReferrals] = useState([]);
  const [tab, setTab] = useState('all');
  const [hideDone, setHideDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    api.get('/referrals/mine').then((res) => setReferrals(res.data.referrals)).catch(() => setError('Could not load requests.')).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    setBusyId(id); setError('');
    try {
      await api.patch(`/referrals/${id}/status`, { status });
      await load();
    } catch {
      setError('Could not update this request.');
    } finally {
      setBusyId(null);
    }
  };

  const visible = referrals.filter((r) => !hideDone || r.status === 'pending');
  const counts = TABS.reduce((acc, t) => ({ ...acc, [t]: t === 'all' ? visible.length : visible.filter((r) => r.match?.category === t).length }), {});
  const shown = visible
    .filter((r) => tab === 'all' || r.match?.category === tab)
    // pending first, then best match first
    .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || (b.match?.score ?? 0) - (a.match?.score ?? 0));

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Referral inbox</h1>
      <p className="text-ink/60 text-sm mb-6">Requests sorted by how well each student fits the job they asked about.</p>

      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      <div className="flex flex-wrap items-center gap-2 mb-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`btn-pop px-4 py-1.5 rounded-full border text-sm capitalize focus-ring ${tab === t ? 'bg-ink text-paper border-ink' : 'border-line text-ink/70 hover:border-ink'}`}>
            {t === 'all' ? 'All' : t === 'nojob' ? 'No job linked' : t === 'incomplete' ? 'Incomplete' : `${t} match`} ({counts[t]})
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between mb-6">
        <p className="text-xs text-ink/50">{TAB_HINT[tab]}</p>
        <label className="text-xs text-ink/60 flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} /> Pending only
        </label>
      </div>

      {loading ? <p className="text-ink/50 text-sm">Loading…</p> : shown.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">{referrals.length === 0 ? 'No requests yet' : 'Nothing in this group'}</p>
          <p className="text-ink/50 text-sm mt-1">{referrals.length === 0 ? 'When students request a referral for one of your openings, it will land here.' : 'Try another tab or untick "Pending only".'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <div key={r._id} className="card-lift border border-line rounded-2xl p-5 bg-white/50">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Link to={`/candidates/${r.student?._id}${r.job?._id ? `?jobId=${r.job._id}` : ''}`} className="text-ink font-medium underline-offset-2 hover:underline">
                    {r.student?.name}
                  </Link>
                  <p className="text-sm text-ink/60">
                    for {r.jobTitle} · {r.student?.college || 'College not set'}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <MatchBadge match={r.match} />
                  <span className={`text-xs px-3 py-1 rounded-full capitalize ${STYLES[r.status]}`}>{statusLabel(r.status)}</span>
                </div>
              </div>

              {r.match?.reason && <p className="text-xs text-ink/50 mt-2">{r.match.reason}</p>}

              {(r.match?.matchedSkills?.length > 0 || r.match?.missingSkills?.length > 0) && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {r.match.matchedSkills.map((s) => <span key={s} className="text-xs px-2 py-0.5 rounded-full border border-signal/40 text-signal bg-signal/5">{s}</span>)}
                  {r.match.missingSkills.map((s) => <span key={s} className="text-xs px-2 py-0.5 rounded-full border border-line text-ink/40 line-through">{s}</span>)}
                </div>
              )}

              {r.message && <p className="text-sm text-ink/70 mt-3">"{r.message}"</p>}
              {r.status !== 'pending' && <StatusTracker referral={r} />}
              {r.contactRevealed && <ContactReveal variant="employee" referral={r} />}
              <ReadinessPanel resume={r.resume} audience="employee" />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {['referred', 'in_progress', 'interview'].includes(r.status) && (
                  <span className="w-full text-xs text-ink/50">Update the stage as you hear back:</span>
                )}
                {(NEXT[r.status] || []).map((next) => (
                  <button
                    key={next}
                    disabled={busyId === r._id}
                    onClick={() => updateStatus(r._id, next)}
                    className={`btn-pop px-4 py-1.5 rounded-full text-sm disabled:opacity-50 focus-ring ${ACTION_STYLE[next]}`}
                  >
                    {ACTION_LABELS[next]}
                  </button>
                ))}
                <Link to={`/candidates/${r.student?._id}${r.job?._id ? `?jobId=${r.job._id}` : ''}`} className="text-sm text-ink/60 hover:text-ink underline underline-offset-2 ml-auto">
                  Full profile and skill report →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

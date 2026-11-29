import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ContactReveal from '../components/ContactReveal';
import MatchBadge from '../components/MatchBadge';

const BADGE = {
  pending: 'bg-line text-ink/70',
  accepted: 'bg-signal/15 text-signal',
  declined: 'bg-clay/15 text-clay',
  withdrawn: 'bg-line text-ink/50',
};
const LABEL = { pending: 'Pending', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' };

// Students see invitations they received; employees see the ones they sent.
export default function Invitations() {
  const { user } = useAuth();
  const isEmployee = user.role === 'employee';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    api.get('/invitations/mine').then((res) => setItems(res.data.invitations)).catch(() => setError('Could not load invitations.')).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const act = async (id, request) => {
    setBusyId(id); setError('');
    try { await request(); await load(); }
    catch (err) { setError(err.response?.data?.message || 'Something went wrong.'); }
    finally { setBusyId(null); }
  };
  const respond = (id, status) => act(id, () => api.patch(`/invitations/${id}/respond`, { status }));
  const withdraw = (id) => act(id, () => api.patch(`/invitations/${id}/withdraw`));

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Invitations</h1>
      <p className="text-ink/60 text-sm mb-8">
        {isEmployee ? 'Students you have invited to connect about your openings.' : 'Employees who would like to connect with you about a job.'}
      </p>

      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      {loading ? <p className="text-ink/50 text-sm">Loading…</p> : items.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">No invitations yet</p>
          <p className="text-ink/50 text-sm mt-1 max-w-sm mx-auto">
            {isEmployee
              ? 'Open one of your openings, go to Find candidates, and invite a strong match.'
              : 'Complete your profile and upload a resume. Employees can find you and invite you when you match their openings.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <div key={i._id} className="card-lift border border-line rounded-2xl p-5 bg-white/50">
              <div className="flex items-start justify-between gap-4">
                <div>
                  {isEmployee ? (
                    <Link to={`/candidates/${i.student?._id}?jobId=${i.job}`} className="text-ink font-medium underline-offset-2 hover:underline">{i.student?.name}</Link>
                  ) : (
                    <p className="text-ink font-medium">{i.employee?.name} <span className="text-ink/40 font-normal">· {i.company}</span></p>
                  )}
                  <p className="text-sm text-ink/60">for {i.jobTitle}{isEmployee && i.student?.college ? ` · ${i.student.college}` : ''}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {i.matchScore != null && <MatchBadge match={{ score: i.matchScore, category: i.matchScore >= 70 ? 'high' : i.matchScore >= 40 ? 'medium' : 'low' }} />}
                  <span className={`text-xs px-3 py-1 rounded-full ${BADGE[i.status]}`}>{LABEL[i.status]}</span>
                </div>
              </div>

              {i.message && <p className="text-sm text-ink/70 mt-3">"{i.message}"</p>}
              <p className="text-xs text-ink/40 mt-2">{isEmployee ? 'Sent' : 'Received'} {new Date(i.createdAt).toLocaleDateString()}</p>

              {i.status === 'pending' && !isEmployee && (
                <div className="mt-4 flex gap-2">
                  <button disabled={busyId === i._id} onClick={() => respond(i._id, 'accepted')} className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper text-sm hover:bg-signal/90 disabled:opacity-50 focus-ring">Accept</button>
                  <button disabled={busyId === i._id} onClick={() => respond(i._id, 'declined')} className="btn-pop px-4 py-1.5 rounded-full border border-line text-sm hover:border-ink disabled:opacity-50 focus-ring">Decline</button>
                </div>
              )}
              {i.status === 'pending' && isEmployee && (
                <div className="mt-4">
                  <button disabled={busyId === i._id} onClick={() => withdraw(i._id)} className="btn-pop px-4 py-1.5 rounded-full border border-line text-sm hover:border-clay text-clay disabled:opacity-50 focus-ring">Withdraw</button>
                </div>
              )}

              {i.contactRevealed && (
                <ContactReveal
                  variant={isEmployee ? 'employee' : 'student'}
                  referral={i}
                  heading={isEmployee ? 'Invitation accepted ✓' : '🎉 You are now connected!'}
                  footer={isEmployee ? 'You can now reach this student directly.' : 'You can now contact them directly.'}
                >
                  {!isEmployee && (
                    <Link to={`/referrals?jobId=${i.job}`} className="inline-block mt-3 text-sm text-signal underline underline-offset-2">
                      Request a referral for this job →
                    </Link>
                  )}
                </ContactReveal>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

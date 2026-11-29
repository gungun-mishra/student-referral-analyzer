import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import MatchBadge from '../components/MatchBadge';

const FILTERS = ['all', 'high', 'medium', 'low', 'incomplete'];

export default function Candidates() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [inviteFor, setInviteFor] = useState(null);
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.get(`/jobs/${id}/candidates`).then((res) => setData(res.data)).catch(() => setError('Could not load candidates.'));
  }, [id]);

  if (error) return <p className="max-w-3xl mx-auto px-6 py-14 text-clay text-sm">{error}</p>;
  if (!data) return <p className="max-w-3xl mx-auto px-6 py-14 text-ink/50 text-sm">Loading…</p>;

  const sendInvite = async (studentId) => {
    setInviteBusy(true); setNotice('');
    try {
      await api.post('/invitations', { studentId, jobId: id, message: inviteMsg });
      setData((d) => ({ ...d, candidates: d.candidates.map((c) => (c.student._id === studentId ? { ...c, invitation: 'pending' } : c)) }));
      setInviteFor(null); setInviteMsg('');
      setNotice('Invitation sent. The student has been notified.');
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not send the invitation.');
    } finally {
      setInviteBusy(false);
    }
  };

  const counts = FILTERS.reduce((acc, f) => ({ ...acc, [f]: f === 'all' ? data.candidates.length : data.candidates.filter((c) => c.match.category === f).length }), {});
  const shown = data.candidates.filter((c) => filter === 'all' || c.match.category === filter);

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <Link to="/employee/jobs" className="text-sm text-ink/50 hover:text-ink">← Back to openings</Link>
      <h1 className="font-display text-3xl text-ink mt-3 mb-1">{data.job.title}</h1>
      <p className="text-ink/60 text-sm mb-6">Required: {data.job.skills.join(', ') || 'none listed'}</p>

      <div className="flex flex-wrap gap-2 mb-6">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`btn-pop px-4 py-1.5 rounded-full border text-sm capitalize focus-ring ${filter === f ? 'bg-ink text-paper border-ink' : 'border-line text-ink/70 hover:border-ink'}`}>
            {f} ({counts[f]})
          </button>
        ))}
      </div>

      {notice && <div className="mb-4 text-sm text-ink/70 border border-line bg-white/60 rounded-lg px-3 py-2">{notice}</div>}

      {shown.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">No candidates in this group</p>
          <p className="text-ink/50 text-sm mt-1">Students appear here once they register and upload a resume.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map(({ student, resume, match, invitation }) => (
            <div key={student._id} className="card-lift border border-line rounded-2xl p-5 bg-white/50">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Link to={`/candidates/${student._id}?jobId=${id}`} className="text-ink font-medium underline-offset-2 hover:underline">{student.name}</Link>
                  <p className="text-sm text-ink/60">{[student.degree, student.branch, student.college].filter(Boolean).join(' · ') || 'Profile not filled in'}{student.graduationYear ? ` · ${student.graduationYear}` : ''}</p>
                </div>
                <MatchBadge match={match} />
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {match.matchedSkills.map((s) => <span key={s} className="text-xs px-2 py-0.5 rounded-full border border-signal/40 text-signal bg-signal/5">{s}</span>)}
                {match.missingSkills.map((s) => <span key={s} className="text-xs px-2 py-0.5 rounded-full border border-line text-ink/40 line-through">{s}</span>)}
              </div>

              <p className="text-xs text-ink/50 mt-3">
                {student.projectCount} projects · {student.internshipCount} internships · {student.certificationCount} certifications
                {resume ? ` · ATS ${resume.atsScore} · Readiness ${resume.readinessScore ?? 'n/a'}` : ' · no resume uploaded'}
              </p>

              <div className="mt-4 pt-4 border-t border-line">
                {invitation === 'pending' && <span className="text-xs px-3 py-1 rounded-full bg-line text-ink/70">Invitation sent, waiting for a reply</span>}
                {invitation === 'accepted' && (
                  <Link to="/employee/invitations" className="text-xs px-3 py-1 rounded-full bg-signal/15 text-signal">Accepted, contact shared. View →</Link>
                )}
                {(!invitation || invitation === 'declined' || invitation === 'withdrawn') &&
                  (inviteFor === student._id ? (
                    <div className="space-y-2 animate-fade-slide-up">
                      <textarea
                        rows={2}
                        maxLength={500}
                        placeholder={`Say why you think they fit the ${data.job.title} role (optional)`}
                        className="w-full border border-line rounded-lg px-3 py-2 text-sm bg-white focus-ring"
                        value={inviteMsg}
                        onChange={(e) => setInviteMsg(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button disabled={inviteBusy} onClick={() => sendInvite(student._id)} className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper text-sm hover:bg-signal/90 disabled:opacity-50 focus-ring">
                          {inviteBusy ? 'Sending…' : 'Send invitation'}
                        </button>
                        <button onClick={() => setInviteFor(null)} className="px-4 py-1.5 rounded-full border border-line text-sm hover:border-ink focus-ring">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => { setInviteFor(student._id); setInviteMsg(''); setNotice(''); }} className="btn-pop px-4 py-1.5 rounded-full border border-line text-sm hover:border-ink focus-ring">
                      {invitation === 'declined' ? 'Invite again' : 'Invite to connect'}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

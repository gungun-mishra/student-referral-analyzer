import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ContactReveal from '../components/ContactReveal';
import StatusTracker from '../components/StatusTracker';
import { STYLES, statusLabel } from '../utils/status';


export default function Referrals() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const [jobInfo, setJobInfo] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    employeeId: '',
    resumeId: searchParams.get('resumeId') || '',
    jobTitle: '',
    company: '',
    jobLink: '',
    message: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const req = await api.get('/referrals/mine');
      setReferrals(req.data.referrals);
      if (user.role === 'student') {
        const [empRes, resumeRes] = await Promise.all([
          api.get('/referrals/employees'),
          api.get('/resumes/mine'),
        ]);
        setEmployees(empRes.data.employees);
        setResumes(resumeRes.data.resumes);
      }
    } catch (err) {
      setError('Could not load referrals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (jobId && user.role === 'student') {
      api.get('/jobs').then((res) => {
        const found = res.data.jobs.find((x) => x.job._id === jobId);
        if (found) setJobInfo(found);
      });
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/referrals', jobId ? { ...form, jobId } : form);
      setSuccess('Referral request sent.');
      setForm({ employeeId: '', resumeId: '', jobTitle: '', company: '', jobLink: '', message: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send request');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/referrals/${id}/status`, { status });
      load();
    } catch (err) {
      setError('Could not update status');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Referrals</h1>
      <p className="text-ink/60 text-sm mb-8">
        {user.role === 'student' ? 'Request a referral from someone inside a company.' : 'Requests students have sent you.'}
      </p>

      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}
      {success && <div className="mb-4 text-sm text-signal border border-signal/30 bg-signal/5 rounded-lg px-3 py-2 animate-fade-slide-up">{success}</div>}

      {user.role === 'student' && (
        <form onSubmit={handleSubmit} className="border border-line rounded-2xl p-6 bg-white/60 mb-10 space-y-4">
          <p className="text-sm font-medium text-ink">New request</p>

          <div>
            <label className="block text-sm text-ink/70 mb-1">Resume to send</label>
            <select required className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.resumeId} onChange={(e) => setForm({ ...form, resumeId: e.target.value })}>
              <option value="">Select a resume…</option>
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>{r.fileName} — ATS {r.atsScore}</option>
              ))}
            </select>
          </div>

          {jobId ? (
            <div className="border border-signal/30 bg-signal/5 rounded-xl px-4 py-3 text-sm">
              <p className="text-ink font-medium">{jobInfo ? `${jobInfo.job.title} at ${jobInfo.job.company}` : 'Loading job…'}</p>
              <p className="text-ink/60">Your request goes to the employee who posted this opening{jobInfo ? ` (${jobInfo.match.score}% match)` : ''}.</p>
            </div>
          ) : (
            <>
          <div>
            <label className="block text-sm text-ink/70 mb-1">Employee</label>
            <select required className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Select an employee…</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>{e.name} — {e.company} ({e.jobTitle})</option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-ink/70 mb-1">Job title</label>
              <input required className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-ink/70 mb-1">Company</label>
              <input required className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
          </div>

            </>
          )}

          <div>
            <label className="block text-sm text-ink/70 mb-1">Job posting link (optional)</label>
            <input className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.jobLink} onChange={(e) => setForm({ ...form, jobLink: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm text-ink/70 mb-1">Message (optional)</label>
            <textarea rows={3} className="w-full border border-line rounded-lg px-3 py-2 bg-white focus-ring transition-shadow focus:shadow-sm" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>

          <button type="submit" className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring">
            Send request
          </button>
        </form>
      )}

      <p className="text-sm font-medium text-ink mb-3">{user.role === 'student' ? 'Sent requests' : 'Received requests'}</p>
      {loading ? (
        <p className="text-ink/50 text-sm">Loading…</p>
      ) : referrals.length === 0 ? (
        <p className="text-ink/50 text-sm">Nothing here yet.</p>
      ) : (
        <div className="space-y-3">
          {referrals.map((r) => (
            <div key={r._id} className="card-lift border border-line rounded-2xl p-4 bg-white/40">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-ink font-medium">{r.jobTitle} · {r.company}</p>
                  <p className="text-sm text-ink/60">
                    {user.role === 'student' ? `To ${r.employee?.name}` : `From ${r.student?.name} (${r.student?.college || 'N/A'})`}
                  </p>
                  {r.message && <p className="text-sm text-ink/70 mt-2">"{r.message}"</p>}
                  {user.role === 'student' && r.status === 'pending' && (
                    <p className="text-xs text-ink/40 mt-2">Their email and LinkedIn unlock when they accept your request.</p>
                  )}
                </div>
                <span className={`text-xs px-3 py-1 rounded-full capitalize transition-colors duration-300 ${STYLES[r.status]}`}>{statusLabel(r.status)}</span>
              </div>

              <StatusTracker referral={r} />
              {user.role === 'student' && r.contactRevealed && <ContactReveal variant="student" referral={r} />}

              {r.matchScore != null && (
                <p className="mt-2 text-xs text-ink/50">Job match: <span className="text-ink font-medium">{r.matchScore}%</span></p>
              )}

              {user.role === 'employee' && r.status === 'pending' && (
                <div className="mt-4 flex gap-2">
                  <button onClick={() => updateStatus(r._id, 'accepted')} className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper text-sm hover:bg-signal/90 focus-ring">
                    Accept
                  </button>
                  <button onClick={() => updateStatus(r._id, 'rejected')} className="btn-pop px-4 py-1.5 rounded-full border border-line text-sm hover:border-ink focus-ring">
                    Decline
                  </button>
                </div>
              )}
              {user.role === 'employee' && r.status === 'accepted' && (
                <div className="mt-4">
                  <button onClick={() => updateStatus(r._id, 'referred')} className="btn-pop px-4 py-1.5 rounded-full bg-ink text-paper text-sm hover:bg-ink/90 focus-ring">
                    Mark as referred
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import ScoreRing from '../components/ScoreRing';
import ReadinessPanel from '../components/ReadinessPanel';
import ContactReveal from '../components/ContactReveal';
import StatusTracker from '../components/StatusTracker';

function TrendLine({ values }) {
  const w = 600, h = 90, pad = 8;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => [pad + (i * (w - pad * 2)) / (values.length - 1), h - pad - ((v - min) / range) * (h - pad * 2)]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24">
      <polyline fill="none" stroke="#2F5D50" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pts.map((p) => p.join(',')).join(' ')} />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#F7F5F0" stroke="#2F5D50" strokeWidth="2" />)}
    </svg>
  );
}

export default function StudentDashboard() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [latest, setLatest] = useState(null);
  const [tailoring, setTailoring] = useState(false);
  const [tailoredText, setTailoredText] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [referralCount, setReferralCount] = useState(0);
  const [referrals, setReferrals] = useState([]);
  const [pendingInvites, setPendingInvites] = useState(0);

  const loadResumes = async () => {
    try {
      const res = await api.get('/resumes/mine');
      setResumes(res.data.resumes);
    } catch (err) {
      setError('Could not load your resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
    api.get('/invitations/mine').then((res) => setPendingInvites(res.data.invitations.filter((i) => i.status === 'pending').length)).catch(() => {});
    api.get('/referrals/mine').then((res) => { setReferralCount(res.data.referrals.length); setReferrals(res.data.referrals); }).catch(() => {});
  }, []);

  const scores = [...resumes].reverse().map((r) => r.atsScore ?? 0); // oldest -> newest
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const bestScore = scores.length ? Math.max(...scores) : null;

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setUploading(true);
    setLatest(null);
    setTailoredText('');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLatest(res.data.resume);
      loadResumes();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload/analysis failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleTailor = async () => {
    if (!latest) return;
    setError('');
    setTailoring(true);
    try {
      const res = await api.post(`/resumes/${latest._id}/tailor`, {});
      setTailoredText(res.data.tailoredText);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate a tailored version.');
    } finally {
      setTailoring(false);
    }
  };

  const handleDeleteResume = async (id) => {
    if (!confirm('Delete this resume and its analysis? This can\'t be undone.')) return;
    setError('');
    setDeletingId(id);
    try {
      await api.delete(`/resumes/${id}`);
      setResumes((prev) => prev.filter((r) => r._id !== id));
      if (latest?._id === id) {
        setLatest(null);
        setTailoredText('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete this resume.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadTailored = () => {
    const blob = new Blob([tailoredText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tailored-${latest?.fileName?.replace(/\.pdf$/i, '') || 'resume'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      {pendingInvites > 0 && (
        <Link to="/invitations" className="card-lift mb-6 flex items-center justify-between border border-signal/30 bg-signal/5 rounded-xl px-4 py-3 text-sm">
          <span className="text-ink">You have {pendingInvites} invitation{pendingInvites > 1 ? 's' : ''} waiting for your reply</span>
          <span className="text-signal underline underline-offset-2">View →</span>
        </Link>
      )}

      {referrals.filter((r) => r.contactRevealed).map((r) => (
        <div key={r._id} className="mb-6">
          <ContactReveal variant="student" referral={r} />
          <StatusTracker referral={r} boxed />
        </div>
      ))}

      <h1 className="font-display text-3xl text-ink mb-1">Your resumes</h1>
      <p className="text-ink/60 text-sm mb-8">Upload a PDF to get an AI-scored breakdown.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          ['Resumes analyzed', resumes.length],
          ['Average ATS score', avgScore ?? '—'],
          ['Best score', bestScore ?? '—'],
          ['Referrals sent', referralCount],
        ].map(([label, value]) => (
          <div key={label} className="card-lift border border-line rounded-2xl p-4 bg-white/60">
            <p className="text-[11px] uppercase tracking-wide text-ink/40 mb-1">{label}</p>
            <p className="font-display text-2xl text-ink">{value}</p>
          </div>
        ))}
      </div>

      {scores.length >= 2 && (
        <div className="border border-line rounded-2xl p-5 bg-white/60 mb-8">
          <div className="flex items-baseline justify-between mb-2">
            <p className="text-sm font-medium text-ink">Score trend</p>
            <p className={`text-xs ${scores[scores.length - 1] >= scores[0] ? 'text-signal' : 'text-clay'}`}>
              {scores[scores.length - 1] - scores[0] >= 0 ? '+' : ''}{scores[scores.length - 1] - scores[0]} since your first upload
            </p>
          </div>
          <TrendLine values={scores} />
        </div>
      )}

      <label className="block border-2 border-dashed border-line rounded-2xl px-6 py-10 text-center cursor-pointer hover:border-signal hover:bg-signal/5 transition-colors duration-200">
        <input type="file" accept="application/pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <span className="h-6 w-6 rounded-full border-2 border-signal border-t-transparent animate-spin" />
            <p className="text-ink font-medium">Analyzing your resume…</p>
          </div>
        ) : (
          <>
            <p className="text-ink font-medium">Click to upload a PDF resume</p>
            <p className="text-ink/50 text-sm mt-1">Max 5MB</p>
          </>
        )}
      </label>

      {error && (
        <div className="mt-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>
      )}

      {latest && (
        <div className="mt-8 border border-line rounded-2xl p-6 bg-white/60 animate-fade-slide-up">
          <div className="flex items-baseline justify-between mb-4">
            <p className="text-xs uppercase tracking-wide text-ink/40">Latest analysis · {latest.fileName}</p>
            <Link to={`/referrals?resumeId=${latest._id}`} className="text-sm text-signal underline underline-offset-2 hover:text-signal/80">
              Request a referral with this →
            </Link>
          </div>

          <div className="flex items-center gap-5 mb-5">
            <ScoreRing score={latest.atsScore} size={100} strokeWidth={9} />
            <p className="text-ink/70 text-sm">{latest.summary}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <p className="text-sm font-medium text-ink mb-2">Strengths</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {latest.strengths?.map((s, i) => <li key={i}>— {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium text-ink mb-2">Weaknesses</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {latest.weaknesses?.length ? latest.weaknesses.map((s, i) => <li key={i}>— {s}</li>) : <li>None flagged</li>}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium text-ink mb-2">Suggestions</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {latest.suggestions?.map((s, i) => <li key={i}>— {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium text-ink mb-2">Missing keywords</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {latest.missingKeywords?.length ? latest.missingKeywords.map((s, i) => <li key={i}>— {s}</li>) : <li>None flagged</li>}
              </ul>
            </div>
          </div>

          <ReadinessPanel resume={latest} audience="student" defaultOpen />

          <div className="mt-6 pt-6 border-t border-line">
            {!tailoredText ? (
              <button
                onClick={handleTailor}
                disabled={tailoring}
                className="btn-pop px-5 py-2 rounded-full bg-ink text-paper text-sm hover:bg-ink/90 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:scale-100 focus-ring"
              >
                {tailoring ? 'Rewriting your resume…' : 'Tailor this resume with AI →'}
              </button>
            ) : (
              <div className="animate-fade-slide-up">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-ink">AI-tailored draft</p>
                  <div className="flex gap-3">
                    <button onClick={() => navigator.clipboard.writeText(tailoredText)} className="text-sm text-signal underline underline-offset-2 hover:text-signal/80">
                      Copy
                    </button>
                    <button onClick={handleDownloadTailored} className="text-sm text-signal underline underline-offset-2 hover:text-signal/80">
                      Download .txt
                    </button>
                  </div>
                </div>
                <p className="text-xs text-ink/50 mb-2">
                  Bracketed text like [X%] means the AI didn't have a real number to use — fill in your own before sending this anywhere. Edit freely below.
                </p>
                <textarea
                  className="w-full h-80 border border-line rounded-lg px-3 py-2 text-sm bg-white focus-ring font-mono transition-shadow focus:shadow-sm"
                  value={tailoredText}
                  onChange={(e) => setTailoredText(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-12">
        <p className="text-sm font-medium text-ink mb-3">History</p>
        {loading ? (
          <p className="text-ink/50 text-sm">Loading…</p>
        ) : resumes.length === 0 ? (
          <div className="border border-dashed border-line rounded-2xl p-8 text-center">
            <p className="text-ink font-medium">Your first resume is one upload away</p>
            <p className="text-ink/50 text-sm mt-1 max-w-sm mx-auto">Upload a PDF above and you will get an ATS score, specific fixes, and a referral-readiness read that employees see.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {resumes.map((r) => (
              <div
                key={r._id}
                className={`card-lift flex items-center justify-between px-4 py-3 bg-white/40 border border-line rounded-xl transition-opacity duration-200 ${
                  deletingId === r._id ? 'opacity-40' : ''
                }`}
              >
                <div>
                  <p className="text-sm text-ink">{r.fileName}</p>
                  <p className="text-xs text-ink/50">{new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-4">
                  {r.readinessScore != null && <span className="text-xs text-ink/50" title="Referral readiness">Readiness {r.readinessScore}</span>}
                  <span className="font-display text-lg text-signal" title="ATS score">{r.atsScore}</span>
                  <button
                    onClick={() => { setLatest(r); setTailoredText(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="text-sm text-ink/60 hover:text-ink underline underline-offset-2"
                  >
                    View analysis
                  </button>
                  <Link to={`/referrals?resumeId=${r._id}`} className="text-sm text-ink/60 hover:text-ink underline underline-offset-2">
                    Request referral
                  </Link>
                  <button
                    onClick={() => handleDeleteResume(r._id)}
                    disabled={deletingId === r._id}
                    title="Delete this resume"
                    aria-label="Delete this resume"
                    className="btn-pop p-1.5 rounded-full text-ink/40 hover:text-clay hover:bg-clay/10 disabled:opacity-50 focus-ring"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import MatchBadge from '../components/MatchBadge';
import ReadinessPanel from '../components/ReadinessPanel';
import { safeUrl } from '../utils/links';

const Section = ({ title, children }) => (
  <div className="border border-line rounded-2xl p-6 bg-white/60 mb-4">
    <p className="text-sm font-medium text-ink mb-3">{title}</p>
    {children}
  </div>
);

export default function CandidateProfile() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    api.get(`/profile/candidate/${id}${jobId ? `?jobId=${jobId}` : ''}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load this candidate.'));
  }, [id, jobId]);

  // The PDF route needs the login token, so a plain link would be refused. Fetch it, then open it.
  const openPdf = async () => {
  setPdfBusy(true);

  try {
    const res = await api.get(`/resumes/${data.resume._id}/file`, {
      responseType: 'blob',
    });

    window.open(
      URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' })),
      '_blank'
    );

  } catch (err) {
  let message = 'Could not open the resume PDF.';

  if (err.response?.data instanceof Blob) {
    try {
      const errorData = JSON.parse(await err.response.data.text());
      message = errorData.message || message;
    } catch {}
  } else {
    message = err.response?.data?.message || message;
  }

  setError(message);

  } finally {
    setPdfBusy(false);
  }
};

  if (error) return <p className="max-w-3xl mx-auto px-6 py-14 text-clay text-sm">{error}</p>;
  if (!data) return <p className="max-w-3xl mx-auto px-6 py-14 text-ink/50 text-sm">Loading…</p>;

  const { student: s, resume, match, job } = data;
  const matched = new Set((match?.matchedSkills || []).map((x) => x.toLowerCase()));

  return (
    <div className="max-w-3xl mx-auto px-6 py-14 animate-fade-slide-up">
      <button onClick={() => history.back()} className="text-sm text-ink/50 hover:text-ink">← Back</button>

      <div className="flex items-start justify-between gap-4 mt-3 mb-6">
        <div>
          <h1 className="font-display text-3xl text-ink">{s.name}</h1>
          {s.headline && <p className="text-ink/70 mt-1">{s.headline}</p>}
          <p className="text-sm text-ink/60 mt-1">
            {[s.degree, s.branch, s.college].filter(Boolean).join(' · ') || 'Education not filled in'}
            {s.graduationYear ? ` · ${s.graduationYear}` : ''}{s.cgpa ? ` · CGPA ${s.cgpa}` : ''}
          </p>
        </div>
        {match && <MatchBadge match={match} />}
      </div>

      {match && job && (
        <Section title={`Match against: ${job.title}`}>
          <p className="text-sm text-ink/70">
            Skills {match.breakdown.skills}/60 · Evidence {match.breakdown.evidence}/15 · Experience {match.breakdown.experience}/15 · Profile {match.breakdown.profile}/10
          </p>
          {match.missingSkills.length > 0 && <p className="text-sm mt-2">Missing: <span className="text-clay">{match.missingSkills.join(', ')}</span></p>}
        </Section>
      )}

      <Section title="Skill report">
        {s.skills?.length ? (
          <div className="flex flex-wrap gap-1.5">
            {s.skills.map((k) => (
              <span key={k} className={`text-xs px-2 py-0.5 rounded-full border ${matched.has(k.toLowerCase()) ? 'border-signal/40 text-signal bg-signal/5' : 'border-line text-ink/60'}`}>{k}</span>
            ))}
          </div>
        ) : <p className="text-sm text-ink/50">No skills listed.</p>}
        <p className="text-xs text-ink/50 mt-3">
          {s.projects?.length || 0} projects · {s.internships?.length || 0} internships · {s.certifications?.length || 0} certifications · {s.experienceYears || 0} years experience
        </p>
        <p className="text-xs text-ink/40 mt-1">Skill assessment results are not available yet.</p>
      </Section>

      <Section title="Projects">
        {s.projects?.length ? (
          <div className="space-y-3">
            {s.projects.map((p, i) => (
              <div key={i}>
                <p className="text-sm text-ink font-medium">{p.title}</p>
                {p.description && <p className="text-sm text-ink/70">{p.description}</p>}
                {p.tech?.length > 0 && <p className="text-xs text-ink/50 mt-0.5">{p.tech.join(', ')}</p>}
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-ink/50">No projects added.</p>}
      </Section>

      <div className="grid sm:grid-cols-2 gap-4">
        <Section title="Internships">
          {s.internships?.length ? s.internships.map((it, i) => (
            <p key={i} className="text-sm text-ink/70 mb-1">{it.role} at {it.company}{it.duration ? ` (${it.duration})` : ''}</p>
          )) : <p className="text-sm text-ink/50">None added.</p>}
        </Section>
        <Section title="Certifications">
          {s.certifications?.length ? s.certifications.map((c, i) => <p key={i} className="text-sm text-ink/70 mb-1">{c}</p>) : <p className="text-sm text-ink/50">None added.</p>}
        </Section>
      </div>

      <Section title="Contact">
        {data.contactRevealed ? (
          <div className="text-sm space-y-1">
            <p><span className="text-ink/50 inline-block w-20">Email</span>{s.email ? <a href={`mailto:${s.email}`} className="text-signal underline underline-offset-2">{s.email}</a> : 'Not provided'}</p>
            <p><span className="text-ink/50 inline-block w-20">LinkedIn</span>{safeUrl(s.linkedin) ? <a href={safeUrl(s.linkedin)} target="_blank" rel="noreferrer noopener" className="text-signal underline underline-offset-2">View Profile</a> : 'Not provided'}</p>
          </div>
        ) : (
          <p className="text-sm text-ink/50">Email and LinkedIn are shared once you accept this student's referral request, or once they accept your invitation.</p>
        )}
      </Section>

      <Section title="Resume">
        {resume ? (
          <>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="text-sm text-ink">{resume.fileName}</p>
              <p className="text-sm text-ink/60">ATS score <span className="text-ink font-medium">{resume.atsScore}</span></p>
              <button onClick={openPdf} disabled={pdfBusy} className="btn-pop px-4 py-1.5 rounded-full bg-ink text-paper text-sm hover:bg-ink/90 disabled:opacity-50 focus-ring">
                {pdfBusy ? 'Opening…' : 'View resume PDF'}
              </button>
            </div>
            {data.resumeCount > 1 && <p className="text-xs text-ink/50 mt-2">Showing their most recent of {data.resumeCount} uploads.</p>}
            <ReadinessPanel resume={resume} audience="employee" defaultOpen />
          </>
        ) : <p className="text-sm text-ink/50">This student has not uploaded a resume yet.</p>}
      </Section>
    </div>
  );
}

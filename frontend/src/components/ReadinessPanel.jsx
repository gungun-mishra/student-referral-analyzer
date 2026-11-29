import { useState } from 'react';

function colors(score) {
  if (score >= 70) return { text: 'text-signal', bg: 'bg-signal/10', border: 'border-signal/30' };
  if (score >= 45) return { text: 'text-clay', bg: 'bg-clay/10', border: 'border-clay/30' };
  return { text: 'text-[#B3433A]', bg: 'bg-[#B3433A]/10', border: 'border-[#B3433A]/30' };
}

const COPY = {
  employee: {
    sub: 'Written for you, not an ATS score.',
    good: 'Why you might vouch for them',
    bad: 'Worth asking about first',
  },
  student: {
    sub: 'How an employee is likely to read your resume.',
    good: 'What builds trust',
    bad: 'What may make them hesitate',
  },
};

// The "referral readiness" score: a different question from the ATS score.
// ATS asks "does this contain the right keywords?"; this asks "would a person
// feel comfortable putting their name behind this candidate?"
export default function ReadinessPanel({ resume, audience = 'employee', defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  if (resume?.readinessScore == null) return null;
  const c = colors(resume.readinessScore);
  const t = COPY[audience];

  return (
    <div className={`mt-4 border ${c.border} ${c.bg} rounded-xl p-4`}>
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-left focus-ring rounded">
        <div className="flex items-center gap-3">
          <span className={`font-display text-2xl ${c.text}`}>{resume.readinessScore}</span>
          <div>
            <p className="text-sm font-medium text-ink">Referral readiness</p>
            <p className="text-xs text-ink/50">{t.sub} Tap to {open ? 'collapse' : 'expand'}</p>
          </div>
        </div>
        <span className={`text-ink/40 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>

      {open && (
        <div className="mt-3 pt-3 border-t border-line/60 animate-fade-slide-up">
          {resume.readinessSummary && <p className="text-sm text-ink/70 mb-3">{resume.readinessSummary}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-ink mb-1">{t.good}</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {resume.readinessPositives?.length ? resume.readinessPositives.map((p, i) => <li key={i}>— {p}</li>) : <li>Nothing specific flagged</li>}
              </ul>
            </div>
            <div>
              <p className="text-xs font-medium text-ink mb-1">{t.bad}</p>
              <ul className="text-sm text-ink/70 space-y-1">
                {resume.readinessConcerns?.length ? resume.readinessConcerns.map((p, i) => <li key={i}>— {p}</li>) : <li>Nothing specific flagged</li>}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

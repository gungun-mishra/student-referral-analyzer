import { safeUrl } from '../utils/links';

// Shown only after the employee has accepted a request. The server withholds the other
// person's email/LinkedIn until then, so this card can only ever render revealed details.
//   variant="student"  -> the student sees the employee's details
//   variant="employee" -> the employee sees the student's details
export default function ContactReveal({ variant, referral: r, heading: headingOverride, footer: footerOverride, children }) {
  const forStudent = variant === 'student';
  const person = forStudent ? r.employee : r.student;
  const link = safeUrl(person?.linkedin);
  const HEADINGS = {
    student: {
      accepted: '🎉 Your referral request has been accepted!',
      referred: '🎉 You have been referred!',
      in_progress: 'Your application is in progress',
      interview: 'You have reached the interview stage',
      selected: '🎉 Congratulations, you were selected!',
      not_selected: 'Not selected this time. Keep going',
    },
    employee: {
      accepted: 'Referral request accepted ✓',
      referred: 'Marked as referred ✓',
      in_progress: 'Application in progress',
      interview: 'Candidate is at the interview stage',
      selected: 'Candidate selected ✓',
      not_selected: 'Candidate not selected',
    },
  };
  const heading = headingOverride || HEADINGS[forStudent ? 'student' : 'employee'][r.status] || 'Referral request accepted ✓';

  const Row = ({ label, children }) => (
    <div className="flex gap-2 text-sm">
      <dt className="text-ink/50 w-24 shrink-0">{label}</dt>
      <dd className="text-ink min-w-0 break-words">{children}</dd>
    </div>
  );

  return (
    <div className="mt-4 border border-signal/30 bg-signal/5 rounded-xl p-4 animate-fade-slide-up">
      <p className="text-sm font-medium text-signal mb-3">{heading}</p>
      <dl className="space-y-1.5">
        {forStudent ? (
          <>
            <Row label="Employee">{person?.name}</Row>
            <Row label="Company">{r.company}</Row>
            <Row label="Position">{r.jobTitle}</Row>
          </>
        ) : (
          <>
            <Row label="Student">{person?.name}{person?.college ? ` · ${person.college}` : ''}</Row>
            <Row label="For">{r.jobTitle}</Row>
          </>
        )}
        <Row label="Email">
          {person?.email ? <a href={`mailto:${person.email}`} className="text-signal underline underline-offset-2">{person.email}</a> : 'Not provided'}
        </Row>
        <Row label="LinkedIn">
          {link ? <a href={link} target="_blank" rel="noreferrer noopener" className="text-signal underline underline-offset-2">View Profile</a> : 'Not provided'}
        </Row>
      </dl>
      <p className="text-xs text-ink/60 mt-3">
        {footerOverride || (forStudent ? 'You can now contact your referrer directly.' : 'You can now reach this student directly.')}
      </p>
      {children}
    </div>
  );
}

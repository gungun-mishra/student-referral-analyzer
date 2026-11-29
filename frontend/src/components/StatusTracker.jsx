import { STEPS, STEP_LABELS } from '../utils/status';

// A progress line for one referral: Requested > Accepted > Referred > In progress > Interview > Selected.
// A bad ending (Declined / Not selected) stops the line with a red final step.
export default function StatusTracker({ referral: r, boxed = false }) {
  const history = r.statusHistory || [];
  const when = {};
  history.forEach((h) => { when[h.status] = h.at; });
  if (!when.pending && r.createdAt) when.pending = r.createdAt;

  const bad = r.status === 'rejected' || r.status === 'not_selected';

  // Furthest step reached. Falls back to the current status for requests made before history was recorded.
  const idxs = [...history.map((h) => h.status), r.status].filter((s) => STEPS.includes(s)).map((s) => STEPS.indexOf(s));
  let reached = idxs.length ? Math.max(...idxs) : 0;
  if (r.status === 'not_selected') reached = Math.max(reached, STEPS.indexOf('referred'));
  if (r.status === 'rejected') reached = 0;

  const nodes = STEPS.slice(0, bad ? reached + 1 : STEPS.length).map((key, i) => ({
    key,
    label: STEP_LABELS[key],
    state: bad || i < reached || (i === reached && r.status === 'selected') ? 'done' : i === reached ? 'current' : 'todo',
    at: when[key],
  }));
  if (bad) nodes.push({ key: r.status, label: STEP_LABELS[r.status], state: 'bad', at: when[r.status] });

  const circle = {
    done: 'bg-signal text-paper',
    current: 'bg-paper border-2 border-signal text-signal',
    todo: 'bg-paper border border-line text-ink/30',
    bad: 'bg-clay text-paper',
  };
  const icon = { done: '✓', current: '●', todo: '', bad: '✕' };

  const body = (
    <ol className="flex items-start w-full" aria-label="Referral progress">
      {nodes.map((n, i) => (
        <li key={n.key} className="flex-1 flex flex-col items-center relative min-w-0" title={n.at ? `${n.label}: ${new Date(n.at).toLocaleDateString()}` : n.label}>
          {i > 0 && <span className={`absolute top-3 right-1/2 w-full h-0.5 ${n.state === 'bad' ? 'bg-clay/50' : n.state === 'todo' ? 'bg-line' : 'bg-signal'}`} />}
          <span className={`relative z-10 h-6 w-6 rounded-full flex items-center justify-center text-[11px] transition-colors duration-300 ${circle[n.state]}`}>{icon[n.state]}</span>
          <span className={`mt-1.5 text-[11px] text-center leading-tight ${n.state === 'todo' ? 'text-ink/35' : n.state === 'bad' ? 'text-clay' : 'text-ink/70'}`}>{n.label}</span>
        </li>
      ))}
    </ol>
  );

  return boxed ? <div className="mt-3 border border-line rounded-xl px-4 py-3 bg-white/50">{body}</div> : <div className="mt-4">{body}</div>;
}

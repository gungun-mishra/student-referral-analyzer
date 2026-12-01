const STYLES = {
  high: 'bg-signal/15 text-signal',
  medium: 'bg-clay/15 text-clay',
  low: 'bg-line text-ink/60',
  incomplete: 'bg-ink/10 text-ink/60',
  nojob: 'bg-line text-ink/60',
};
const LABELS = { high: 'High match', medium: 'Medium match', low: 'Low match', incomplete: 'Incomplete profile', nojob: 'No job linked' };

export default function MatchBadge({ match }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xs px-3 py-1 rounded-full ${STYLES[match.category]}`}>
      {match.category !== 'nojob' && match.score != null && <span className="font-display text-base leading-none">{match.score}%</span>}
      {LABELS[match.category]}
    </span>
  );
}

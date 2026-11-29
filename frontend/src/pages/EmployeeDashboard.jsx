import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ContactReveal from '../components/ContactReveal';
import StatusTracker from '../components/StatusTracker';
import { REFERRED_OR_LATER } from '../utils/status';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/referrals/mine')
      .then((res) => setReferrals(res.data.referrals))
      .finally(() => setLoading(false));
  }, []);

  const pending = referrals.filter((r) => r.status === 'pending').length;

  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Welcome, {user.name}</h1>
      <p className="text-ink/60 text-sm mb-8">{user.jobTitle} at {user.company}</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <div className="card-lift border border-line rounded-2xl p-5 bg-white/60">
          <p className="text-xs uppercase tracking-wide text-ink/40 mb-2">Pending requests</p>
          <p className="font-display text-3xl text-signal">{loading ? '—' : pending}</p>
        </div>
        <div className="card-lift border border-line rounded-2xl p-5 bg-white/60">
          <p className="text-xs uppercase tracking-wide text-ink/40 mb-2">Total received</p>
          <p className="font-display text-3xl text-ink">{loading ? '—' : referrals.length}</p>
        </div>
        <div className="card-lift border border-line rounded-2xl p-5 bg-white/60">
          <p className="text-xs uppercase tracking-wide text-ink/40 mb-2">Referred</p>
          <p className="font-display text-3xl text-ink">{loading ? '—' : referrals.filter((r) => REFERRED_OR_LATER.includes(r.status)).length}</p>
        </div>
        <div className="card-lift border border-line rounded-2xl p-5 bg-white/60">
          <p className="text-xs uppercase tracking-wide text-ink/40 mb-2">Selected</p>
          <p className="font-display text-3xl text-signal">{loading ? '—' : referrals.filter((r) => r.status === 'selected').length}</p>
        </div>
      </div>

      {referrals.some((r) => r.contactRevealed) && (
        <div className="mb-10">
          <p className="text-sm font-medium text-ink mb-1">Accepted requests</p>
          {referrals.filter((r) => r.contactRevealed).map((r) => (
            <div key={r._id} className="mb-4">
              <ContactReveal variant="employee" referral={r} />
              <StatusTracker referral={r} boxed />
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <Link to="/employee/jobs" className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring inline-block">
          Manage openings →
        </Link>
        <Link to="/referrals" className="btn-pop px-6 py-2.5 rounded-full border border-line hover:border-ink focus-ring inline-block">
          Review requests
        </Link>
      </div>
    </div>
  );
}

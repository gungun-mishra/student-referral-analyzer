import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes] = await Promise.all([api.get('/admin/stats'), api.get('/admin/users')]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users);
    } catch (err) {
      setError('Could not load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      load();
    } catch (err) {
      setError('Could not delete user.');
    }
  };

  const handleVerify = async (id) => {
    try {
      await api.patch(`/admin/users/${id}/verify-employee`);
      load();
    } catch (err) {
      setError('Could not verify employee.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Admin panel</h1>
      <p className="text-ink/60 text-sm mb-8">Platform-wide overview.</p>

      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      {loading ? (
        <p className="text-ink/50 text-sm">Loading…</p>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            <Stat label="Students" value={stats.studentCount} />
            <Stat label="Employees" value={stats.employeeCount} />
            <Stat label="Resumes analyzed" value={stats.resumeCount} />
            <Stat label="Referral requests" value={stats.referralCount} />
            <Stat label="Avg. ATS score" value={stats.averageAtsScore ?? '—'} />
            <Stat label="Referred" value={stats.referralsByStatus?.referred || 0} />
          </div>

          <p className="text-sm font-medium text-ink mb-3">Users</p>
          <div className="border border-line rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-ink text-paper text-left">
                <tr>
                  <th className="px-4 py-2 font-normal">Name</th>
                  <th className="px-4 py-2 font-normal">Email</th>
                  <th className="px-4 py-2 font-normal">Role</th>
                  <th className="px-4 py-2 font-normal">Status</th>
                  <th className="px-4 py-2 font-normal"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u._id} className="bg-white/40 hover:bg-white/80 transition-colors duration-150">
                    <td className="px-4 py-2 text-ink">{u.name}</td>
                    <td className="px-4 py-2 text-ink/70">{u.email}</td>
                    <td className="px-4 py-2 text-ink/70 capitalize">{u.role}</td>
                    <td className="px-4 py-2 text-ink/70">
                      {u.role === 'employee' ? (u.isVerifiedEmployee ? 'Verified' : 'Unverified') : '—'}
                    </td>
                    <td className="px-4 py-2 text-right space-x-3">
                      {u.role === 'employee' && !u.isVerifiedEmployee && (
                        <button onClick={() => handleVerify(u._id)} className="text-signal underline underline-offset-2 hover:text-signal/80">
                          Verify
                        </button>
                      )}
                      {u.role !== 'admin' && (
                        <button onClick={() => handleDelete(u._id)} className="text-clay underline underline-offset-2 hover:text-clay/80">
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card-lift border border-line rounded-2xl p-5 bg-white/60">
      <p className="text-xs uppercase tracking-wide text-ink/40 mb-2">{label}</p>
      <p className="font-display text-3xl text-ink">{value}</p>
    </div>
  );
}

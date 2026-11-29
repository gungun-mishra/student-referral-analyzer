import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'employee' ? '/employee' : '/student';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="border-b border-line bg-paper/95 backdrop-blur sticky top-0 z-20">
      <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-xl tracking-tight text-ink">
          Referly
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          {user ? (
            <>
              <Link to={dashboardPath} className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">
                Dashboard
              </Link>
              {user.role === 'student' && (
                <>
                  <Link to="/jobs" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Jobs</Link>
                  <Link to="/invitations" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Invitations</Link>
                  <Link to="/profile" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Profile</Link>
                </>
              )}
              {user.role === 'employee' && (
                <>
                  <Link to="/employee/jobs" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Openings</Link>
                  <Link to="/employee/invitations" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Invitations</Link>
                  <Link to="/employee/profile" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Profile</Link>
                </>
              )}
              {user.role !== 'admin' && (
                <Link to="/referrals" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">Referrals</Link>
              )}
              {user.role !== 'admin' && <NotificationBell />}
              <span className="text-ink/40 hidden sm:inline">{user.name} · {user.role}</span>
              <button
                onClick={handleLogout}
                className="btn-pop px-4 py-1.5 rounded-full border border-line text-ink hover:border-ink focus-ring"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-ink/70 hover:text-ink transition-colors focus-ring rounded">
                Log in
              </Link>
              <Link
                to="/register"
                className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

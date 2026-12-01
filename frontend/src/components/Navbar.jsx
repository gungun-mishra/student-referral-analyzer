import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const linkCls = 'text-ink/70 hover:text-ink transition-colors focus-ring rounded';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close the phone menu after every page change.
  useEffect(() => { setOpen(false); }, [location.pathname]);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'employee' ? '/employee' : '/student';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // One list of links, shown in a row on wide screens and as a menu on phones.
  const links = [];
  if (user) {
    links.push([dashboardPath, 'Dashboard']);
    if (user.role === 'student') {
      links.push(['/jobs', 'Jobs'], ['/quiz', 'Quizzes'], ['/invitations', 'Invitations'], ['/profile', 'Profile']);
    }
    if (user.role === 'employee') {
      links.push(['/employee/jobs', 'Openings'], ['/employee/invitations', 'Invitations'], ['/employee/profile', 'Profile']);
    }
    if (user.role !== 'admin') links.push(['/referrals', 'Referrals']);
  }

  return (
    <header className="border-b border-line bg-paper md:bg-paper/95 md:backdrop-blur sticky top-0 z-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-xl tracking-tight text-ink">
          Referly
        </Link>

        {/* Wide screens: links */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {user ? (
            links.map(([to, label]) => <Link key={to} to={to} className={linkCls}>{label}</Link>)
          ) : (
            <>
              <Link to="/login" className={linkCls}>Log in</Link>
              <Link to="/register" className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring">Get started</Link>
            </>
          )}
        </nav>

        {/* Right side: bell (one copy only, it polls the server), name + log out on wide screens, menu button on phones */}
        <div className="flex items-center gap-3 text-sm">
          {user && user.role !== 'admin' && <NotificationBell />}
          {user && <span className="text-ink/40 hidden lg:inline">{user.name} · {user.role}</span>}
          {user && (
            <button onClick={handleLogout} className="hidden md:inline-block btn-pop px-4 py-1.5 rounded-full border border-line text-ink hover:border-ink focus-ring">
              Log out
            </button>
          )}
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="md:hidden p-2 rounded-lg border border-line text-ink focus-ring"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <><line x1="6" y1="6" x2="18" y2="18" /><line x1="6" y1="18" x2="18" y2="6" /></> : <><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></>}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden absolute left-0 right-0 top-full border-b border-line bg-paper px-4 py-3 flex flex-col text-sm shadow-lg max-h-[calc(100vh-4rem)] overflow-y-auto">
          {user ? (
            <>
              <p className="text-xs text-ink/40 px-2 pb-2">{user.name} · {user.role}</p>
              {links.map(([to, label]) => (
                <Link key={to} to={to} className="px-2 py-3 text-ink/80 hover:text-ink border-b border-line/60 focus-ring rounded">{label}</Link>
              ))}
              <button onClick={handleLogout} className="mt-3 self-start btn-pop px-4 py-1.5 rounded-full border border-line text-ink hover:border-ink focus-ring">Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-2 py-3 text-ink/80 border-b border-line/60">Log in</Link>
              <Link to="/register" className="mt-3 self-start btn-pop px-4 py-1.5 rounded-full bg-signal text-paper focus-ring">Get started</Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}

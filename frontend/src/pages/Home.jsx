import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ScoreRing from '../components/ScoreRing';

export default function Home() {
  const { user } = useAuth();
  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'employee' ? '/employee' : '/student';

  return (
    <div className="max-w-5xl mx-auto px-6">
      <section className="py-24 grid md:grid-cols-[1.2fr,1fr] gap-12 items-center">
        <div>
          <h1 className="font-display text-5xl md:text-6xl leading-[1.05] text-ink">
            Your resume, read the way a hiring team reads it.
          </h1>
          <p className="mt-6 text-lg text-ink/70 max-w-md">
            Upload a resume, get an AI-scored breakdown of what's working and what isn't, then
            request a referral directly from someone already inside the company.
          </p>
          <div className="mt-8 flex gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="btn-pop px-6 py-3 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring"
              >
                Go to your dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="btn-pop px-6 py-3 rounded-full bg-signal text-paper hover:bg-signal/90 focus-ring"
                >
                  Create an account
                </Link>
                <Link
                  to="/login"
                  className="btn-pop px-6 py-3 rounded-full border border-line text-ink hover:border-ink focus-ring"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="card-lift border border-line rounded-2xl p-6 bg-white/60">
          <p className="text-xs uppercase tracking-wide text-ink/40 mb-4">Sample ATS read-out</p>
          <ScoreRing score={78} size={96} strokeWidth={8} />
          <ul className="space-y-2 text-sm text-ink/70 mt-5">
            <li>— Strong action verbs across all three roles</li>
            <li>— Missing quantified impact on the internship bullet</li>
            <li>— "React" appears, but "TypeScript" doesn't — add it if true</li>
          </ul>
        </div>
      </section>

      <section className="py-16 border-t border-line grid md:grid-cols-3 gap-10">
        <div>
          <p className="font-display text-2xl mb-2 text-ink">1. Upload</p>
          <p className="text-ink/70 text-sm">Drop in a PDF resume. We extract the text and keep the original on file.</p>
        </div>
        <div>
          <p className="font-display text-2xl mb-2 text-ink">2. Analyze</p>
          <p className="text-ink/70 text-sm">Gemini scores it against ATS conventions and flags specific fixes.</p>
        </div>
        <div>
          <p className="font-display text-2xl mb-2 text-ink">3. Request a referral</p>
          <p className="text-ink/70 text-sm">Send your best version straight to an employee at the company you want.</p>
        </div>
      </section>
    </div>
  );
}

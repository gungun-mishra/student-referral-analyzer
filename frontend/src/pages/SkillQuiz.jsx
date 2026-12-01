import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function SkillQuiz() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [quiz, setQuiz] = useState(null); // { assessmentId, skill, questions }
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  const load = () =>
    api.get('/assessments/mine')
      .then((res) => setSkills(res.data.skills))
      .catch(() => setError('Could not load your skills.'))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const start = async (skill) => {
    setError(''); setBusy(skill); setResult(null);
    try {
      const res = await api.post('/assessments/start', { skill });
      setQuiz(res.data);
      setAnswers(new Array(res.data.questions.length).fill(null));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the quiz.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setError(''); setBusy('submit');
    try {
      const res = await api.post(`/assessments/${quiz.assessmentId}/submit`, { answers });
      setResult(res.data);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the quiz.');
    } finally {
      setBusy(false);
    }
  };

  const leave = () => { setQuiz(null); setResult(null); setAnswers([]); };
  const unanswered = answers.filter((a) => a === null).length;

  // ----- result screen -----
  if (quiz && result) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-14">
        <p className="text-xs uppercase tracking-wide text-ink/40 mb-1">Quiz result</p>
        <h1 className="font-display text-3xl text-ink mb-1">{result.skill}: {result.score}/{result.total}</h1>
        <p className="text-ink/60 text-sm mb-8">Employers can see this score on your profile. You can retake it after 24 hours.</p>
        <div className="space-y-4">
          {quiz.questions.map((q, i) => {
            const d = result.detail[i];
            return (
              <div key={i} className={`border rounded-2xl p-5 bg-white/60 ${d.correct ? 'border-signal/40' : 'border-clay/40'}`}>
                <p className="text-sm font-medium text-ink mb-2">{i + 1}. {q.question}</p>
                <ul className="text-sm space-y-1">
                  {q.options.map((o, j) => (
                    <li key={j} className={j === d.correctIndex ? 'text-signal font-medium' : j === d.chosen ? 'text-clay line-through' : 'text-ink/60'}>
                      {LETTERS[j]}. {o}{j === d.correctIndex ? ' ✓' : ''}
                    </li>
                  ))}
                </ul>
                {d.explanation && <p className="text-xs text-ink/60 mt-3">{d.explanation}</p>}
              </div>
            );
          })}
        </div>
        <button onClick={leave} className="btn-pop mt-8 px-6 py-2.5 rounded-full bg-ink text-paper hover:bg-ink/90 focus-ring">Back to my skills</button>
      </div>
    );
  }

  // ----- quiz in progress -----
  if (quiz) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-14">
        <button onClick={leave} className="text-sm text-ink/50 hover:text-ink">← Leave (your questions are kept)</button>
        <h1 className="font-display text-3xl text-ink mt-3 mb-1">{quiz.skill} quiz</h1>
        <p className="text-ink/60 text-sm mb-6">{quiz.questions.length} questions. One answer each. This is a self-check, not a proctored exam.</p>
        {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-4">
          {quiz.questions.map((q, i) => (
            <fieldset key={i} className="border border-line rounded-2xl p-5 bg-white/60">
              <legend className="sr-only">Question {i + 1}</legend>
              <p className="text-sm font-medium text-ink mb-3">{i + 1}. {q.question}</p>
              <div className="space-y-2">
                {q.options.map((o, j) => (
                  <label key={j} className={`flex items-start gap-3 text-sm rounded-lg border px-3 py-2 cursor-pointer transition-colors ${answers[i] === j ? 'border-signal bg-signal/5 text-ink' : 'border-line text-ink/70 hover:border-ink/40'}`}>
                    <input type="radio" name={`q${i}`} className="mt-1" checked={answers[i] === j} onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))} />
                    <span>{LETTERS[j]}. {o}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-4">
          <button onClick={submit} disabled={unanswered > 0 || busy === 'submit'} className="btn-pop px-6 py-2.5 rounded-full bg-signal text-paper hover:bg-signal/90 disabled:opacity-50 focus-ring">
            {busy === 'submit' ? 'Submitting…' : 'Submit answers'}
          </button>
          {unanswered > 0 && <p className="text-xs text-ink/50">{unanswered} unanswered</p>}
        </div>
      </div>
    );
  }

  // ----- skill list -----
  return (
    <div className="max-w-3xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl text-ink mb-1">Skill quizzes</h1>
      <p className="text-ink/60 text-sm mb-8">Back up the skills on your profile with a short quiz. Employers see your score next to each skill.</p>
      {error && <div className="mb-4 text-sm text-clay border border-clay/30 bg-clay/5 rounded-lg px-3 py-2">{error}</div>}

      {loading ? <p className="text-ink/50 text-sm">Loading…</p> : skills.length === 0 ? (
        <div className="border border-dashed border-line rounded-2xl p-10 text-center">
          <p className="text-ink font-medium">No skills on your profile yet</p>
          <p className="text-ink/50 text-sm mt-1">Add your technical skills first, then come back to take a quiz.</p>
          <Link to="/profile" className="btn-pop inline-block mt-4 px-5 py-2 rounded-full bg-ink text-paper text-sm hover:bg-ink/90 focus-ring">Go to profile</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {skills.map(({ skill, last, canRetakeAt }) => {
            const waiting = canRetakeAt && new Date(canRetakeAt) > new Date();
            return (
              <div key={skill} className="card-lift border border-line rounded-2xl p-4 bg-white/50 flex items-center justify-between gap-4">
                <div>
                  <p className="text-ink font-medium">{skill}</p>
                  <p className="text-xs text-ink/50">
                    {last ? `Last score ${last.score}/${last.total} · ${new Date(last.completedAt).toLocaleDateString()}` : 'Not taken yet'}
                  </p>
                </div>
                <button
                  onClick={() => start(skill)}
                  disabled={!!busy || waiting}
                  title={waiting ? `Retake available ${new Date(canRetakeAt).toLocaleString()}` : ''}
                  className="btn-pop px-4 py-1.5 rounded-full bg-signal text-paper text-sm hover:bg-signal/90 disabled:opacity-50 focus-ring whitespace-nowrap"
                >
                  {busy === skill ? 'Preparing…' : waiting ? 'Retake tomorrow' : last ? 'Retake' : 'Take quiz'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

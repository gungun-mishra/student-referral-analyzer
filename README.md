# Referly — AI-Powered Student Referral & Resume Analyzer

Full-stack MERN app: students upload a resume (PDF), get an AI-generated ATS score and
improvement suggestions (Google Gemini), optionally get an AI-rewritten "tailored" draft,
then request referrals from employees at companies they're targeting. Includes an admin panel.

## Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth, Multer (file upload),
  `pdf-parse` (text extraction), Google Generative AI SDK (Gemini `gemini-3.1-flash-lite`).
- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios.
- **Deployment target:** Frontend → Vercel, Backend → Render, Database → MongoDB Atlas.

## 1. Local setup

### Prerequisites
- Node.js 18+
- A MongoDB Atlas cluster (free tier is fine)
- A Gemini API key from https://aistudio.google.com/app/apikey

### Backend
```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET, GEMINI_API_KEY
npm install
npm run dev        # http://localhost:5000
```

Seed an admin account:
```bash
node scripts/seedAdmin.js
```

If MongoDB auth fails, run the diagnostic script for a masked connection string + detailed error:
```bash
node scripts/debugConnection.js
```

### Frontend
```bash
cd frontend
cp .env.example .env    # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev              # http://localhost:5173
```

## 2. How it works

- **Auth:** JWT issued on register/login, stored in `localStorage`, sent as
  `Authorization: Bearer <token>`. Role (`student` / `employee` / `admin`) is enforced by
  backend middleware (`protect`, `authorize`).
- **Resume analysis:** PDF parsed server-side with `pdf-parse`, sent to Gemini with a prompt
  returning strict JSON (ATS score, strengths, weaknesses, suggestions, missing keywords).
  If `GEMINI_API_KEY` is missing or the call fails, a local heuristic scorer runs instead so
  the feature still works in dev — check your backend terminal for the logged error if you
  see "Heuristic analysis" in the UI when you expected a real AI score.
- **AI resume tailoring:** from a resume's analysis, the "Tailor this resume with AI" button
  sends the original text + its own weaknesses/suggestions/keywords back to Gemini and gets
  an improved draft, editable in the browser, copyable, and downloadable as `.txt`.
- **Referrals:** student picks an analyzed resume + an employee and submits a request;
  employee can accept/decline/mark referred. Admin sees all users, all referrals, basic stats.
- **Storage:** resume PDFs are stored as binary (`Buffer`) directly in MongoDB for simplicity;
  swap for S3/Cloudinary/GridFS for production scale.

## 3. Deployment

### MongoDB Atlas
Create a free cluster, a database user, allow network access (0.0.0.0/0 for simplicity),
and copy the connection string into `MONGO_URI`.

### Backend → Render
Root directory `backend`. Build: `npm install`. Start: `npm start`. Env vars: `MONGO_URI`,
`JWT_SECRET`, `JWT_EXPIRES_IN`, `GEMINI_API_KEY`, `CLIENT_ORIGIN` (your Vercel URL),
`NODE_ENV=production`. (`render.yaml` included for the Blueprints flow.)

### Frontend → Vercel
Root directory `frontend`. Framework preset: Vite. Env var:
`VITE_API_URL=https://your-backend.onrender.com/api`. After deploying, set `CLIENT_ORIGIN`
on Render to your Vercel URL so CORS allows it.

### Seed the admin in production
```bash
MONGO_URI="<atlas-uri>" ADMIN_EMAIL="you@company.com" ADMIN_PASSWORD="StrongPass!" node scripts/seedAdmin.js
```

## 4. Troubleshooting

- **"bad auth: authentication failed"** — almost always a leftover `<PASSWORD>` placeholder,
  an un-encoded special character in the password, or a stale `.env` nodemon didn't reload.
  Run `node scripts/debugConnection.js` for a clearer picture.
- **Every resume gets a similar/same score, and the result says "Heuristic analysis"** — Gemini
  isn't being reached. Check the backend terminal for a line starting "Gemini analysis failed,
  using fallback scorer:" — that's the real error (bad key, no billing, model retired, etc.).

## 5. Notes & next steps

- Passwords are hashed with bcrypt and stripped from all API responses.
- File size capped at 5MB, `application/pdf` only.
- The Gemini prompts live in `backend/utils/geminiService.js` — tune for your target roles.
- Consider adding: email notifications on referral status change, resume versioning,
  employee-side search/filter, rate limiting on `/api/resumes/upload`.


## Phase 1 features (job openings + matching)

- **Employee**: post job openings (company, title, skills, min. experience, description, location, deadline, apply link), then open "Find candidates" for a ranked list of students with a match score and High / Medium / Low / Incomplete grouping.
- **Student**: fill in a profile (skills, projects, internships, certifications, education), browse jobs ranked by match score with a "Why this score?" breakdown, and request a referral directly from a job.
- **Matching** (`backend/utils/matching.js`): deterministic and explainable. Skills 60, evidence from projects/internships/certs 15, experience 15, profile completeness 10.
- **Referral readiness**: a second AI score, written for the employee deciding whether to vouch for a candidate. Shown on referral requests in the employee view.

New API routes: `GET/POST /api/jobs`, `GET /api/jobs/mine`, `GET /api/jobs/:id/candidates`, `PATCH/DELETE /api/jobs/:id`, `GET/PUT /api/profile/me`.

## Coming in later phases
Candidate profile pages and Smart Referral Inbox (phase 2), invitations + in-app chat + extended statuses (phase 3), notifications (phase 4), skill assessments (phase 5).


## Gemini troubleshooting
Run `node scripts/testGemini.js` in the backend folder. It prints whether your key works and, if not, the exact reason.
The app uses the `@google/genai` SDK (the old `@google/generative-ai` package is deprecated), tries `gemini-3.1-flash-lite` then `gemini-3.5-flash`, retries once on rate limits, and shows the failure reason in the resume summary when it falls back to the heuristic scorer. Set `GEMINI_MODEL` in `.env` to force a specific model.


## Phase 2: Smart Referral Inbox + Candidate Profile

- **Smart Referral Inbox** (employee Referrals page): each request is scored against the job it was sent for and grouped into High / Medium / Low / Incomplete. Pending requests come first, best match first. Accept, decline, or mark as referred from the card.
- **Candidate Profile and Skill Report** (`/candidates/:id?jobId=...`): profile, skills (matched ones highlighted), projects, internships, certifications, resume PDF viewer, ATS score and the referral-readiness read. Opens from the inbox or from Find candidates.
- **Students now see their own readiness feedback** on the dashboard ("what builds trust" / "what may make them hesitate"), and can reopen any old analysis with "View analysis".
- **Skill matching understands aliases**: Node / Node.js / NodeJS, Express / Express.js, JS / JavaScript, Postgres / PostgreSQL and similar all count as the same skill. Matching is whole-word, so "go" no longer matches "good".
- **Deadlines** now last until the end of the chosen day, and expired openings show an "Expired" label for the employee.

New route: `GET /api/profile/candidate/:id?jobId=` (employee/admin).


## Contact reveal after acceptance

Email and LinkedIn are private until an employee accepts a referral request (status `accepted` or `referred`).
- Student dashboard and Referrals page: "Your referral request has been accepted!" with the employee's name, company, position, email and LinkedIn.
- Employee dashboard, inbox and candidate profile: "Referral request accepted" with the student's email and LinkedIn.
- Enforced on the server (`backend/utils/contact.js`), not just hidden in the UI: the API never returns the other person's email or LinkedIn before acceptance, and declined requests never reveal them.
- LinkedIn is entered at registration or on the Profile page (employees have a new Profile page). Links with unsafe schemes such as `javascript:` are rejected.


## Status tracking + notifications

- **Stages:** Pending > Accepted > Referred > In progress > Interview > Selected (or Declined / Not selected). The employee moves a request forward from the inbox; the server only allows forward moves (`backend/utils/status.js`).
- **Progress line** on the student's Referrals page and dashboard, and on the employee's inbox and dashboard. Every stage is timestamped in `statusHistory`.
- **Notifications** (bell in the navbar, unread count, checked every 30 seconds): employees are told about new requests; students are told about every stage change. Click one to jump to the page; "Mark all as read" clears the count.
- Email and LinkedIn unlock at "Accepted" and stay visible through every later stage, including Not selected.

New routes: `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read`.


## Invitations (employee to student)

- Employees invite a student about one of their openings from **Find candidates** ("Invite to connect", with an optional message).
- Students see invitations on the **Invitations** page (and a banner on their dashboard) and **Accept** or **Decline**. Employees can **Withdraw** while pending.
- On accept, both sides see each other's email and LinkedIn, and the student gets a shortcut to request a formal referral for that job. Both sides are notified.
- Rules: one open invitation per student per job; no invitation if the job is closed/expired or the student already requested a referral for it.

## Verifying everything

`docs/VERIFICATION_CHECKLIST.md` is a step-by-step test of every feature. `npm run check` (backend) runs an automatic check of the core rules without needing a database or API key.

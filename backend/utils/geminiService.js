const { GoogleGenAI } = require('@google/genai');

// Models tried in order. Override the first with GEMINI_MODEL in .env.
// (gemini-1.5-* and gemini-2.0-* are retired; gemini-2.5-* shuts down Oct 16 2026.)
const MODEL_CHAIN = [...new Set([process.env.GEMINI_MODEL, 'gemini-3.1-flash-lite', 'gemini-3.5-flash'].filter(Boolean))];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Turns a raw SDK error into a short, human-readable reason that is safe to show in the UI.
function explainError(err) {
  const msg = String(err?.message || err || 'unknown error');
  const status = err?.status || err?.code || (msg.match(/\b(400|401|403|404|429|500|503)\b/) || [])[1];
  if (/API key not valid|API_KEY_INVALID|401|403/i.test(msg) || [401, 403, '401', '403'].includes(status)) return 'Gemini rejected the API key (invalid, restricted, or not enabled).';
  if (/quota|RESOURCE_EXHAUSTED|rate/i.test(msg) || [429, '429'].includes(status)) return 'Gemini rate limit or free-tier quota reached. Wait a minute and try again.';
  if (/not found|404|not supported/i.test(msg) || [404, '404'].includes(status)) return 'The Gemini model name is not available to this key.';
  if (/ENOTFOUND|ECONNREFUSED|fetch failed|network|ETIMEDOUT/i.test(msg)) return 'The server could not reach the Gemini API (network problem).';
  return msg.replace(/\s+/g, ' ').slice(0, 160);
}

// One place that talks to Gemini: tries each model, retries once on rate-limit/overload.
async function generate(prompt, { json = false } = {}) {
  if (!process.env.GEMINI_API_KEY) {
    const e = new Error('No GEMINI_API_KEY is set on the server.');
    e.code = 'NO_API_KEY';
    throw e;
  }
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  let lastErr;

  for (const model of MODEL_CHAIN) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: json ? { responseMimeType: 'application/json' } : undefined,
        });
        const text = typeof response.text === 'function' ? response.text() : response.text;
        if (!text) throw new Error('Gemini returned an empty response.');
        return text;
      } catch (err) {
        lastErr = err;
        const retryable = /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded/i.test(String(err?.message || err));
        console.error(`[gemini] ${model} attempt ${attempt + 1} failed: ${String(err?.message || err).slice(0, 300)}`);
        if (retryable && attempt === 0) { await sleep(2500); continue; }
        break; // non-retryable, or already retried: move on to the next model
      }
    }
  }
  throw lastErr;
}

const parseJson = (raw) => JSON.parse(String(raw).replace(/```json/gi, '').replace(/```/g, '').trim());


const ANALYSIS_PROMPT = `You are an expert ATS (Applicant Tracking System) and resume reviewer.
Analyze the resume text below and return ONLY a valid JSON object (no markdown, no backticks, no preamble) with this exact shape:

{
  "atsScore": <integer 0-100, how well this resume would pass an ATS scan and impress a recruiter>,
  "summary": "<2-3 sentence overall summary>",
  "strengths": ["<short strength 1>", "<short strength 2>", "..."],
  "weaknesses": ["<short weakness 1>", "<short weakness 2>", "..."],
  "suggestions": ["<concrete, actionable improvement 1>", "<...>", "..."],
  "missingKeywords": ["<industry/role keyword that's missing but likely expected>", "..."]
}

Score based on: clear structure/formatting, use of measurable achievements and action verbs, keyword relevance for the likely target role, absence of typos/generic filler, and appropriate length.
Give 3-6 items per array. Be specific and constructive, not generic.

Resume text:
"""
{{RESUME_TEXT}}
"""`;

async function analyzeResumeWithGemini(resumeText) {
  if (!process.env.GEMINI_API_KEY) {
    return localFallbackAnalysis(resumeText, 'No GEMINI_API_KEY configured on the server.');
  }

  try {
    const prompt = ANALYSIS_PROMPT.replace('{{RESUME_TEXT}}', resumeText.slice(0, 15000));
    const parsed = parseJson(await generate(prompt, { json: true }));

    return {
      atsScore: clampScore(parsed.atsScore),
      summary: parsed.summary || '',
      strengths: parsed.strengths || [],
      weaknesses: parsed.weaknesses || [],
      suggestions: parsed.suggestions || [],
      missingKeywords: parsed.missingKeywords || [],
    };
  } catch (err) {
    console.error('Gemini analysis failed, using fallback scorer:', err.message);
    return localFallbackAnalysis(resumeText, `AI unavailable: ${explainError(err)}`);
  }
}

function localFallbackAnalysis(resumeText, note) {
  const text = (resumeText || '').toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const actionVerbs = ['led', 'built', 'developed', 'designed', 'managed', 'created', 'improved', 'implemented', 'launched', 'analyzed'];
  const foundVerbs = actionVerbs.filter((v) => text.includes(v));

  const hasNumbers = /\d/.test(text);
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text);
  const hasSkillsSection = /skills|technologies|tech stack/.test(text);
  const hasEducation = /education|university|college|b\.?tech|bachelor|master/.test(text);

  let score = 40;
  score += Math.min(foundVerbs.length * 4, 20);
  score += hasNumbers ? 10 : 0;
  score += hasEmail ? 5 : 0;
  score += hasSkillsSection ? 10 : 0;
  score += hasEducation ? 5 : 0;
  score += wordCount > 150 && wordCount < 900 ? 10 : 0;

  return {
    atsScore: clampScore(score),
    summary: `Heuristic analysis (${note}) This resume contains roughly ${wordCount} words.`,
    strengths: [
      hasSkillsSection ? 'Includes a dedicated skills section' : null,
      foundVerbs.length > 0 ? 'Uses some strong action verbs' : null,
      hasEducation ? 'Education section is present' : null,
    ].filter(Boolean),
    weaknesses: [
      !hasNumbers ? 'Lacks quantified, measurable achievements' : null,
      foundVerbs.length === 0 ? 'Missing strong action verbs' : null,
      wordCount < 150 ? 'Resume content seems short' : null,
    ].filter(Boolean),
    suggestions: [
      'Quantify achievements with numbers, percentages, or timeframes where possible.',
      'Start bullet points with strong action verbs (Led, Built, Designed, Improved).',
      'Tailor keywords in your Skills section to match the target job description.',
    ],
    missingKeywords: [],
  };
}

function clampScore(score) {
  const n = Number(score);
  if (Number.isNaN(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

const TAILOR_PROMPT = `You are an expert resume writer. Rewrite the resume text below to address the specific
weaknesses and suggestions listed, while keeping every fact truthful — do not invent employers, titles,
dates, or achievements that aren't implied by the original text. Where the original lacks a number the
suggestions ask for, use a bracketed placeholder like [X%] or [add metric] instead of making one up.

Keep the same overall structure and section order as the original. Improve wording, add action verbs,
tighten phrasing, and incorporate the missing keywords naturally where they'd genuinely apply.

Return ONLY the rewritten resume as plain text (no JSON, no markdown formatting, no commentary before or after).

--- WEAKNESSES TO FIX ---
{{WEAKNESSES}}

--- SUGGESTIONS TO APPLY ---
{{SUGGESTIONS}}

--- MISSING KEYWORDS TO WORK IN WHERE RELEVANT ---
{{KEYWORDS}}

--- ORIGINAL RESUME TEXT ---
"""
{{RESUME_TEXT}}
"""`;

async function tailorResumeWithGemini(resumeText, { weaknesses = [], suggestions = [], missingKeywords = [] }) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured on the server, so AI rewriting is unavailable.');
    err.code = 'NO_API_KEY';
    throw err;
  }

  const prompt = TAILOR_PROMPT.replace('{{WEAKNESSES}}', weaknesses.join('\n') || 'None listed')
    .replace('{{SUGGESTIONS}}', suggestions.join('\n') || 'None listed')
    .replace('{{KEYWORDS}}', missingKeywords.join(', ') || 'None listed')
    .replace('{{RESUME_TEXT}}', resumeText.slice(0, 15000));

  try {
    return (await generate(prompt)).trim();
  } catch (err) {
    const e = new Error(`AI rewriting failed: ${explainError(err)}`);
    e.code = err.code;
    throw e;
  }
}

// --- Referral-readiness scoring ---
// Deliberately a DIFFERENT objective than the ATS score: not "will a keyword
// matcher rank this well" but "would a real employee feel comfortable
// vouching for this person with their own reputation?"
const READINESS_PROMPT = `You are an experienced employee asked to refer a candidate for a job. You are NOT an ATS and do NOT care about keyword density. You care whether you would personally put your reputation behind this person.

Return ONLY a valid JSON object (no markdown, no backticks):
{
  "readinessScore": <integer 0-100>,
  "summary": "<2-3 honest sentences written TO the employee deciding whether to refer>",
  "positives": ["<specific credible signal>", "..."],
  "concerns": ["<specific concern, e.g. vague claims, repetition, unverifiable statements>", "..."]
}

Score DOWN for generic/repetitive phrasing, claims with no specifics, keyword-stuffed bullets written for a bot, implausible claims.
Score UP for concrete accomplishments one could ask follow-up questions about, real ownership with outcomes, a coherent story.
Give 2-5 items per array.

Resume text:
"""
{{RESUME_TEXT}}
"""`;

async function analyzeReadinessWithGemini(resumeText) {
  if (!process.env.GEMINI_API_KEY) return localReadinessFallback(resumeText);
  try {
    const parsed = parseJson(await generate(READINESS_PROMPT.replace('{{RESUME_TEXT}}', resumeText.slice(0, 15000)), { json: true }));
    return {
      readinessScore: clampScore(parsed.readinessScore),
      summary: parsed.summary || '',
      positives: parsed.positives || [],
      concerns: parsed.concerns || [],
    };
  } catch (err) {
    console.error('Gemini readiness analysis failed, using fallback:', err.message);
    return localReadinessFallback(resumeText);
  }
}

function localReadinessFallback(resumeText) {
  const text = (resumeText || '').toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const freq = {};
  words.forEach((w) => { if (w.length > 4) freq[w] = (freq[w] || 0) + 1; });
  const repeated = Object.values(freq).filter((c) => c >= 4).length;
  const hasNumbers = /\d/.test(text);
  const verbs = ['built', 'led', 'debugged', 'shipped', 'launched', 'designed', 'reduced', 'increased'].filter((v) => text.includes(v));

  let score = 55 - Math.min(repeated * 5, 25) + (hasNumbers ? 10 : 0) + Math.min(verbs.length * 3, 15);
  return {
    readinessScore: clampScore(score),
    summary: `Heuristic readiness check (AI unavailable). Based on ${words.length} words of resume text.`,
    positives: [hasNumbers ? 'Includes some quantified detail' : null, verbs.length ? 'Uses ownership verbs (built, led, shipped...)' : null].filter(Boolean),
    concerns: [repeated >= 2 ? 'Noticeable word repetition; may read as keyword-stuffed' : null, !hasNumbers ? 'No quantified outcomes to discuss in an interview' : null].filter(Boolean),
  };
}

// Skill self-check quiz: 5 multiple-choice questions on one skill, for an entry-level candidate.
async function generateSkillQuiz(skill) {
  const prompt = `You write fair technical screening questions for fresher / intern candidates.
Write exactly 5 multiple-choice questions that test practical, working knowledge of: "${skill}".
Rules:
- Mix easy and medium difficulty. No trick questions, no questions about version trivia or history.
- Each question has exactly 4 distinct options and exactly ONE correct option.
- Spread the correct answer position across the questions (do not always use the same position).
- Give a one-sentence explanation of why the correct option is right.
Return ONLY valid JSON, no markdown, in this exact shape:
{"questions":[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"..."}]}`;
  return parseJson(await generate(prompt, { json: true }));
}

// Rewrites a resume for ONE job. It may only rearrange and re-word what the resume already says.
async function tailorResumeForJob(resumeText, job) {
  const clip = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const prompt = `You are a careful resume editor helping a student apply to one specific job.

JOB
Title: ${clip(job.title, 120)}
Company: ${clip(job.company, 120)}
Required skills: ${(job.skills || []).map((x) => clip(x, 40)).join(', ')}
Description: ${clip(job.description, 3000)}

STRICT RULES (never break these)
1. Use ONLY facts that are already in the resume below. Do NOT invent employers, projects, dates, degrees, numbers, tools or skills.
2. If a required skill does not appear anywhere in the resume, do NOT add it. List it under "notInResume" instead.
3. Where a bullet has no measurable result, write a placeholder like [X%] or [N users] for the student to fill in with real data. Never make up a number.
4. Do what tailoring honestly allows: put the most relevant projects and skills first, mirror the job's own wording for things the resume really shows (for example "REST APIs" vs "RESTful services"), tighten weak bullets, and write a 2 to 3 sentence summary aimed at this role.
5. Keep contact details exactly as they are. Plain text only, with section headings in capitals, one page of content.

Return ONLY valid JSON, no markdown, in this exact shape:
{"tailoredResume":"<the full rewritten resume as plain text>","keyChanges":["<short description of one change you made>","..."],"notInResume":["<required skill that the resume does not show>","..."]}

RESUME
"""
${String(resumeText || '').slice(0, 15000)}
"""`;
  return parseJson(await generate(prompt, { json: true }));
}

module.exports = { analyzeResumeWithGemini, tailorResumeWithGemini, analyzeReadinessWithGemini, generateSkillQuiz, tailorResumeForJob, generate, explainError, MODEL_CHAIN };

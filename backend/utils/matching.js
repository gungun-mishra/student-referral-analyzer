// Job-to-Candidate matching. Deterministic and explainable on purpose:
// employees can see exactly WHY a candidate scored what they did.
//
// Weights: skills 60 | experience 15 | evidence (projects/internships/certs) 15 | profile completeness 10

// People write the same skill many ways ("Node", "Node.js", "NodeJS"). Everything is
// reduced to a canonical key first so those all count as the same skill.
const ALIASES = {
  nodejs: 'node', expressjs: 'express', reactjs: 'react', vuejs: 'vue', nextjs: 'next',
  angularjs: 'angular', js: 'javascript', ts: 'typescript', postgres: 'postgresql',
  mongo: 'mongodb', tailwindcss: 'tailwind', restapis: 'restapi', restfulapi: 'restapi',
  restfulapis: 'restapi', rest: 'restapi', html5: 'html', css3: 'css', cpp: 'c++',
  csharp: 'c#', golang: 'go', k8s: 'kubernetes', sklearn: 'scikitlearn', ml: 'machinelearning',
  'ms excel': 'excel', msexcel: 'excel', microsoftexcel: 'excel',
};

const stripKey = (s) => String(s || '').toLowerCase().replace(/[\s._\-]/g, '');
const canon = (s) => {
  const k = stripKey(s);
  return ALIASES[k] || k;
};

// All written forms that should count as "this skill appearing in text".
const REVERSE = {};
Object.entries(ALIASES).forEach(([alias, c]) => {
  (REVERSE[c] = REVERSE[c] || new Set()).add(alias);
});
const SPACED = { node: ['node.js', 'node js'], express: ['express.js'], react: ['react.js'], powerbi: ['power bi'],
  tailwind: ['tailwind css'], restapi: ['rest api', 'rest apis', 'restful api'], machinelearning: ['machine learning'], scikitlearn: ['scikit-learn', 'scikit learn'] };

function variantsOf(skill) {
  const c = canon(skill);
  const set = new Set([String(skill).toLowerCase().trim(), c, ...(REVERSE[c] || []), ...(SPACED[c] || [])]);
  return [...set].filter(Boolean);
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole-term match so "go" does not match inside "good" and "java" not inside "javascript".
const textHas = (text, term) => new RegExp(`(^|[^a-z0-9+#])${esc(term)}($|[^a-z0-9+#])`).test(text);
const anyVariantIn = (text, skill) => variantsOf(skill).some((v) => textHas(text, v));

const norm = (s) => String(s || '').toLowerCase();

function computeMatch(job, student, resume) {
  const jobSkills = (job.skills || []).map((s) => String(s).trim()).filter(Boolean); // keep original casing for display
  const studentSkillKeys = new Set((student.skills || []).map(canon));
  const resumeText = norm(resume?.extractedText);

  const evidenceText = norm(
    [
      ...(student.projects || []).map((p) => `${p.title} ${p.description} ${(p.tech || []).join(' ')}`),
      ...(student.internships || []).map((i) => `${i.company} ${i.role}`),
      ...(student.certifications || []),
    ].join(' ')
  );

  const matchedSkills = [];
  const missingSkills = [];
  let skillPoints = 0;
  let evidencedCount = 0;

  jobSkills.forEach((skill) => {
    if (studentSkillKeys.has(canon(skill))) {
      skillPoints += 1;
      matchedSkills.push(skill);
    } else if (resumeText && anyVariantIn(resumeText, skill)) {
      // Not listed on the profile but present in the resume text: partial credit.
      skillPoints += 0.7;
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
    if (evidenceText && anyVariantIn(evidenceText, skill)) evidencedCount += 1;
  });

  const skillScore = jobSkills.length ? (skillPoints / jobSkills.length) * 60 : 30;
  const evidenceScore = jobSkills.length ? (evidencedCount / jobSkills.length) * 15 : 7;

  const effectiveYears = (student.experienceYears || 0) + (student.internships?.length || 0) * 0.5;
  const required = job.minExperience || 0;
  const experienceScore = required === 0 ? 15 : Math.min(1, effectiveYears / required) * 15;

  const completeness = [
    !!resume,
    (student.skills || []).length >= 3,
    (student.projects || []).length > 0,
    !!(student.degree || student.college),
  ];
  const completenessScore = (completeness.filter(Boolean).length / completeness.length) * 10;

  const score = Math.round(skillScore + evidenceScore + experienceScore + completenessScore);
  const incomplete = !resume || (student.skills || []).length === 0;
  const category = incomplete ? 'incomplete' : score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low';

  return {
    score,
    category,
    matchedSkills,
    missingSkills,
    breakdown: {
      skills: Math.round(skillScore),
      evidence: Math.round(evidenceScore),
      experience: Math.round(experienceScore),
      profile: Math.round(completenessScore),
    },
  };
}

module.exports = { computeMatch, canon };

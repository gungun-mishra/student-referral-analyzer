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
  dsa: 'datastructuresandalgorithms', datastructuresalgorithms: 'datastructuresandalgorithms',
  oops: 'oop', objectorientedprogramming: 'oop', objectoriented: 'oop',
};

// "&" counts as "and", so "Data Structures & Algorithms" == "Data Structures and Algorithms".
const stripKey = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[\s._\-]/g, '');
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
  tailwind: ['tailwind css'], restapi: ['rest api', 'rest apis', 'restful api'], machinelearning: ['machine learning'], scikitlearn: ['scikit-learn', 'scikit learn'],
  datastructuresandalgorithms: ['data structures and algorithms', 'data structures & algorithms', 'data structures'],
  oop: ['object oriented programming', 'object-oriented programming', 'object oriented', 'oops'] };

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

// What would raise this student's score for this job, and by how many points.
// Same weights as computeMatch, so every number here is explainable:
//   skill on profile = 60/n points, skill only found in the resume text = 0.7 of that,
//   skill proven in a project/internship/certification = 15/n, experience up to 15, profile checks 2.5 each.
// Nothing here invents a skill: for a skill the student does not have, the action says "only if you really have it".
function explainGap(job, student, resume) {
  const match = computeMatch(job, student, resume);
  const jobSkills = (job.skills || []).map((s) => String(s).trim()).filter(Boolean);
  const n = jobSkills.length || 1;
  const perSkill = 60 / n;
  const perEvidence = 15 / n;

  const studentKeys = new Set((student.skills || []).map(canon));
  const resumeText = norm(resume?.extractedText);
  const evidenceText = norm(
    [
      ...(student.projects || []).map((p) => `${p.title} ${p.description} ${(p.tech || []).join(' ')}`),
      ...(student.internships || []).map((i) => `${i.company} ${i.role}`),
      ...(student.certifications || []),
    ].join(' ')
  );

  const actions = [];
  jobSkills.forEach((skill) => {
    const onProfile = studentKeys.has(canon(skill));
    const inResume = !!resumeText && anyVariantIn(resumeText, skill);
    const evidenced = !!evidenceText && anyVariantIn(evidenceText, skill);
    const profilePts = onProfile ? 0 : inResume ? perSkill * 0.3 : perSkill;
    const evidencePts = evidenced ? 0 : perEvidence;
    const points = profilePts + evidencePts;
    if (points < 0.5) return;

    if (!onProfile && inResume) {
      actions.push({ type: 'list_on_profile', skill, points, profilePts, evidencePts,
        text: `Your resume mentions ${skill}, but your profile does not list it. List it on your profile${evidenced ? '' : ' and show it in a project or internship'}.` });
    } else if (!onProfile) {
      actions.push({ type: 'missing_skill', skill, points, profilePts, evidencePts,
        text: `${skill} is not on your profile or resume. Add it only if you really have it (and show it in a project); otherwise it is a skill to learn.` });
    } else {
      actions.push({ type: 'show_in_project', skill, points, profilePts, evidencePts,
        text: `You list ${skill}, but no project, internship or certification shows it. Add one concrete project or bullet that uses it.` });
    }
  });

  const required = job.minExperience || 0;
  const effectiveYears = (student.experienceYears || 0) + (student.internships?.length || 0) * 0.5;
  if (required > 0 && effectiveYears < required) {
    const pts = (1 - effectiveYears / required) * 15;
    if (pts >= 0.5) {
      actions.push({ type: 'experience', skill: null, points: pts,
        text: `The job asks for ${required} year(s) of experience and you have about ${effectiveYears}. Internships count as half a year each, so another internship or freelance project closes part of this gap.` });
    }
  }

  const profileChecks = [
    [(student.skills || []).length < 3, 'List at least 3 skills on your profile.'],
    [(student.projects || []).length === 0, 'Add at least one project to your profile.'],
    [!(student.degree || student.college), 'Fill in your degree or college.'],
    [!resume, 'Upload your resume.'],
  ];
  profileChecks.forEach(([missing, text]) => {
    if (missing) actions.push({ type: 'profile', skill: null, points: 2.5, text });
  });

  actions.sort((a, b) => b.points - a.points);
  const rounded = actions.map((a) => ({ ...a, points: Math.round(a.points), profilePts: a.profilePts == null ? undefined : Math.round(a.profilePts), evidencePts: a.evidencePts == null ? undefined : Math.round(a.evidencePts) }));
  const potential = Math.min(100, match.score + Math.round(actions.reduce((sum, a) => sum + a.points, 0)));
  return { match, actions: rounded.filter((a) => a.points >= 1), potential };
}

module.exports = { computeMatch, explainGap, canon };

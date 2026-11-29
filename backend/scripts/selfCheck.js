// Quick automatic check of the app's core rules. No database or API key needed.
//   npm run check
const assert = require('assert');
const { computeMatch } = require('../utils/matching');
const { normalizeLinkedin, stripContact, isRevealed } = require('../utils/contact');
const { NEXT, STATUSES } = require('../utils/status');

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; console.log(`  PASS  ${name}`); }
  catch (e) { console.log(`  FAIL  ${name}\n        ${e.message}`); process.exitCode = 1; }
};

console.log('\nMatching');
const job = { skills: ['Node.js', 'Express.js', 'MongoDB', 'REST API'], minExperience: 0.5 };
const strong = { skills: ['Node', 'Express', 'Mongo', 'REST APIs'], degree: 'BTech', projects: [{ title: 'a', description: 'express api', tech: ['Node.js'] }], internships: [{ company: 'x', role: 'dev' }] };
test('skill aliases match (Node = Node.js, Express = Express.js, Mongo = MongoDB)', () => {
  const m = computeMatch(job, strong, { extractedText: 'x' });
  assert.deepStrictEqual(m.missingSkills, []);
  assert.strictEqual(m.category, 'high');
});
test('matched skills keep the employer\'s spelling', () => {
  assert.ok(computeMatch(job, strong, { extractedText: 'x' }).matchedSkills.includes('Node.js'));
});
test('"go" does not match inside "good"', () => {
  const m = computeMatch({ skills: ['Go'], minExperience: 0 }, { skills: ['Python'], degree: 'x' }, { extractedText: 'a good developer' });
  assert.deepStrictEqual(m.matchedSkills, []);
});
test('a student with no resume is "incomplete"', () => {
  assert.strictEqual(computeMatch(job, strong, null).category, 'incomplete');
});
test('a student with unrelated skills is "low"', () => {
  assert.strictEqual(computeMatch(job, { skills: ['Excel'], degree: 'x' }, { extractedText: 'excel' }).category, 'low');
});

console.log('\nPrivacy');
test('LinkedIn: plain and full URLs are accepted', () => {
  assert.strictEqual(normalizeLinkedin('linkedin.com/in/a'), 'https://linkedin.com/in/a');
  assert.strictEqual(normalizeLinkedin('https://x.com/y'), 'https://x.com/y');
});
test('LinkedIn: javascript: and data: links are rejected', () => {
  assert.strictEqual(normalizeLinkedin('javascript:alert(1)'), '');
  assert.strictEqual(normalizeLinkedin('data:text/html,x'), '');
});
test('contact details are stripped from a person object', () => {
  const p = stripContact({ name: 'A', email: 'a@x.com', linkedin: 'https://l.in/a' });
  assert.deepStrictEqual(p, { name: 'A' });
});
test('contact is hidden while pending/declined, shown from "accepted" onwards', () => {
  ['pending', 'rejected'].forEach((s) => assert.strictEqual(isRevealed(s), false));
  ['accepted', 'referred', 'in_progress', 'interview', 'selected', 'not_selected'].forEach((s) => assert.strictEqual(isRevealed(s), true));
});

console.log('\nReferral stages');
test('a pending request can only be accepted or declined', () => {
  assert.deepStrictEqual(NEXT.pending, ['accepted', 'rejected']);
});
test('stages only move forward; final stages have no next step', () => {
  assert.ok(!NEXT.interview.includes('accepted'));
  ['selected', 'not_selected', 'rejected'].forEach((s) => assert.deepStrictEqual(NEXT[s], []));
});
test('every stage is a known status', () => {
  Object.entries(NEXT).forEach(([from, tos]) => { assert.ok(STATUSES.includes(from)); tos.forEach((t) => assert.ok(STATUSES.includes(t))); });
});

console.log(`\n${passed} checks passed${process.exitCode ? ', some FAILED' : ''}.\n`);

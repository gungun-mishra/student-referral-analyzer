// Contact details (email + LinkedIn) are private until a referral request is accepted.
// One rule, used everywhere, so no endpoint can leak them by accident.
const REVEAL_STATUSES = ['accepted', 'referred', 'in_progress', 'interview', 'selected', 'not_selected'];

const isRevealed = (status) => REVEAL_STATUSES.includes(status);

// Accepts "linkedin.com/in/x" or a full URL. Anything with another scheme (javascript:, data:...)
// is dropped, so a stored value can never become a script link.
function normalizeLinkedin(value) {
  const t = String(value || '').trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t.slice(0, 300);
  if (/^[a-z][a-z0-9+.\-]*:/i.test(t)) return '';
  return `https://${t}`.slice(0, 300);
}

// Removes private contact fields from a plain object (mutates and returns it).
function stripContact(person) {
  if (person) {
    delete person.email;
    delete person.linkedin;
  }
  return person;
}

module.exports = { REVEAL_STATUSES, isRevealed, normalizeLinkedin, stripContact };

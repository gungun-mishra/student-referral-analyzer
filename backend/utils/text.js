// Small text clean-ups shared by controllers.

// Removes stray quotes/whitespace around a pasted value: `Software Engineer I"` -> `Software Engineer I`.
const cleanText = (value) =>
  String(value ?? '')
    .replace(/^[\s"'\u201C\u201D\u2018\u2019]+|[\s"'\u201C\u201D\u2018\u2019]+$/g, '')
    .replace(/\s+/g, ' ');

module.exports = { cleanText };

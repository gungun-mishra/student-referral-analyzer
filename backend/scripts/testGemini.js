// Run from the backend folder:  node scripts/testGemini.js
// Tells you in plain words whether Gemini works, and if not, exactly why.
require('dotenv').config();
const { generate, explainError, MODEL_CHAIN } = require('../utils/geminiService');

(async () => {
  console.log('API key present:', !!process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY ? `(starts with ${process.env.GEMINI_API_KEY.slice(0, 4)}..., length ${process.env.GEMINI_API_KEY.length})` : '');
  console.log('Models that will be tried, in order:', MODEL_CHAIN.join(', '));
  console.log('Calling Gemini...\n');
  try {
    const out = await generate('Reply with exactly the single word: working');
    console.log('SUCCESS. Gemini replied:', out.trim());
  } catch (err) {
    console.log('FAILED.');
    console.log('Reason :', explainError(err));
    console.log('Raw    :', String(err?.message || err).slice(0, 400));
  }
})();

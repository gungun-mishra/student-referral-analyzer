require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI || '';

if (!uri) {
  console.log('MONGO_URI is empty or not loaded. Check that .env is in the backend/ folder and the key is spelled MONGO_URI.');
  process.exit(1);
}

const masked = uri.replace(/:\/\/([^:]+):([^@]+)@/, (m, user, pass) => `://${user}:${'*'.repeat(pass.length)}(len ${pass.length})@`);
console.log('Loaded MONGO_URI (password masked):');
console.log(masked);

if (uri.includes('<') || uri.includes('>')) console.log('WARNING: Your URI still contains < or > — placeholder not fully replaced.');
if (/\s/.test(uri)) console.log('WARNING: Your URI contains whitespace characters.');

mongoose.connect(uri)
  .then(() => { console.log('Connected successfully!'); process.exit(0); })
  .catch((err) => { console.log('Connection failed. Full error:'); console.log(err); process.exit(1); });

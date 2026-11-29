require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const DEFAULT_PASSWORD = 'ChangeMe123!';
const reset = process.argv.includes('--reset');

const run = async () => {
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);

  const email = String(process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
  const usingDefault = !process.env.ADMIN_PASSWORD;

  const existing = await User.findOne({ email });
  let changed = false;

  if (!existing) {
    await User.create({ name: 'Platform Admin', email, password, role: 'admin' });
    console.log('Admin account created.');
    changed = true;
  } else if (!reset) {
    if (existing.role === 'admin') {
      console.log('An admin with this email already exists, so nothing was changed.');
      console.log('Forgot the password? Run again with --reset to set a new one.');
    } else {
      console.log(`An account with this email already exists, but its role is "${existing.role}", not admin. Nothing was changed.`);
      console.log('Run again with --reset to turn it into an admin, or use a different ADMIN_EMAIL.');
    }
  } else {
    existing.role = 'admin';
    existing.password = password; // hashed automatically on save
    await existing.save();
    console.log('Existing account updated: role set to admin and password reset.');
    changed = true;
  }

  if (changed) {
    console.log(`\nLog in with:\n  Email   : ${email}\n  Password: ${password}`);
    if (usingDefault) console.log('\nWARNING: this is the default password. Set ADMIN_PASSWORD to something private before you deploy.');
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => { console.error(err); process.exit(1); });


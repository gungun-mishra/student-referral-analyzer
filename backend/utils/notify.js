const Notification = require('../models/Notification');

// A failed notification must never break the action that triggered it
// (e.g. accepting a request), so errors are logged and swallowed.
async function notify(userId, { type, message, link, referral }) {
  try {
    await Notification.create({ user: userId, type, message, link, referral });
  } catch (err) {
    console.error('notify failed:', err.message);
  }
}

module.exports = { notify };

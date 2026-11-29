const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true }, // referral_request | status_change
    message: { type: String, required: true },
    link: { type: String },
    referral: { type: mongoose.Schema.Types.ObjectId, ref: 'Referral' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);

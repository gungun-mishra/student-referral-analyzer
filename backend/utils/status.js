// The life of a referral, and who is told about each step.
const STATUSES = ['pending', 'accepted', 'rejected', 'referred', 'in_progress', 'interview', 'selected', 'not_selected'];

// What an employee may move a request to from each stage. Selected / Not selected / Declined are final.
const NEXT = {
  pending: ['accepted', 'rejected'],
  accepted: ['referred'],
  referred: ['in_progress', 'interview', 'selected', 'not_selected'],
  in_progress: ['interview', 'selected', 'not_selected'],
  interview: ['selected', 'not_selected'],
  selected: [],
  not_selected: [],
  rejected: [],
};

// Message sent to the student when the employee moves the request to `status`.
function studentMessage(status, employeeName, jobTitle) {
  const who = employeeName || 'The employee';
  switch (status) {
    case 'accepted': return `${who} accepted your referral request for ${jobTitle}. Their contact details are now visible.`;
    case 'rejected': return `${who} declined your referral request for ${jobTitle}.`;
    case 'referred': return `${who} has referred you for ${jobTitle}.`;
    case 'in_progress': return `Your application for ${jobTitle} is now in progress.`;
    case 'interview': return `You have reached the interview stage for ${jobTitle}.`;
    case 'selected': return `Congratulations! You were selected for ${jobTitle}.`;
    case 'not_selected': return `Update on ${jobTitle}: you were not selected this time.`;
    default: return `Your referral for ${jobTitle} was updated.`;
  }
}

module.exports = { STATUSES, NEXT, studentMessage };

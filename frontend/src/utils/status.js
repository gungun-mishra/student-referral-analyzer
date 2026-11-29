// Shared by every screen that shows a referral's stage.
export const STEPS = ['pending', 'accepted', 'referred', 'in_progress', 'interview', 'selected'];

export const STEP_LABELS = {
  pending: 'Requested', accepted: 'Accepted', referred: 'Referred',
  in_progress: 'In progress', interview: 'Interview', selected: 'Selected',
  not_selected: 'Not selected', rejected: 'Declined',
};

const BADGE = {
  pending: 'Pending', accepted: 'Accepted', referred: 'Referred', in_progress: 'In progress',
  interview: 'Interview', selected: 'Selected', not_selected: 'Not selected', rejected: 'Declined',
};
export const statusLabel = (s) => BADGE[s] || s;

export const STYLES = {
  pending: 'bg-line text-ink/70',
  accepted: 'bg-signal/15 text-signal',
  referred: 'bg-signal/15 text-signal',
  in_progress: 'bg-signal/15 text-signal',
  interview: 'bg-signal/15 text-signal',
  selected: 'bg-signal text-paper',
  not_selected: 'bg-clay/15 text-clay',
  rejected: 'bg-clay/15 text-clay',
};

// Same rules as the server: what an employee may move a request to from each stage.
export const NEXT = {
  pending: ['accepted', 'rejected'],
  accepted: ['referred'],
  referred: ['in_progress', 'interview', 'selected', 'not_selected'],
  in_progress: ['interview', 'selected', 'not_selected'],
  interview: ['selected', 'not_selected'],
  selected: [], not_selected: [], rejected: [],
};

export const ACTION_LABELS = {
  accepted: 'Accept', rejected: 'Decline', referred: 'Mark as referred',
  in_progress: 'In progress', interview: 'Interview', selected: 'Selected', not_selected: 'Not selected',
};

export const ACTION_STYLE = {
  accepted: 'bg-signal text-paper hover:bg-signal/90',
  selected: 'bg-signal text-paper hover:bg-signal/90',
  referred: 'bg-ink text-paper hover:bg-ink/90',
  in_progress: 'bg-ink text-paper hover:bg-ink/90',
  interview: 'bg-ink text-paper hover:bg-ink/90',
  rejected: 'border border-line hover:border-ink',
  not_selected: 'border border-line hover:border-clay text-clay',
};

// Anything past "accepted" counts as having been referred.
export const REFERRED_OR_LATER = ['referred', 'in_progress', 'interview', 'selected', 'not_selected'];

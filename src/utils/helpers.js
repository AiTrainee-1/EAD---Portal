// ════════════════════════════════════════
// EDP HelpDesk – Utility Functions
// UK Textiles | Garments Industry Helpdesk
// ════════════════════════════════════════

export const DEPARTMENTS = [
  'MANAGEMENT', 'ADMIN', 'ACCOUNTS', 'COSTING', 'DOCUMENTS',
  'MERCH', 'EDP', 'HR', 'FABRIC', 'QUALITY', 'AUDITING', 'AI', 'Other'
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUSES = [
  'Open',
  'In Progress',
  'On Hold',
  'Will be resolved today',
  'Waiting for User',
  'Resolved'
];

export const PRIORITY_CONFIG = {
  Low:      { color: '#22C55E', bg: '#F0FDF4', border: '#86EFAC', ring: '#22C55E', desc: 'Minimal impact' },
  Medium:   { color: '#F59E0B', bg: '#FFFBEB', border: '#FCD34D', ring: '#F59E0B', desc: 'Moderate issue'  },
  High:     { color: '#F97316', bg: '#FFF7ED', border: '#FDBA74', ring: '#F97316', desc: 'Needs attention' },
  Critical: { color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', ring: '#DC2626', desc: 'Immediate action' }
};

export const STATUS_CONFIG = {
  'Open':                   { color: '#2563EB', bg: '#EFF6FF',  border: '#2563EB' },
  'In Progress':            { color: '#D97706', bg: '#FFFBEB',  border: '#D97706' },
  'On Hold':                { color: '#7C3AED', bg: '#F5F3FF',  border: '#7C3AED' },
  'Will be resolved today': { color: '#0891B2', bg: '#ECFEFF',  border: '#0891B2' },
  'Waiting for User':       { color: '#C2410C', bg: '#FFF7ED',  border: '#C2410C' },
  'Resolved':               { color: '#059669', bg: '#ECFDF5',  border: '#059669' },
};

export const PURCHASE_OPTIONS = ['NO', 'YES', 'DONE'];

export const PURCHASE_CONFIG = {
  NO:   { label: '✗ No',    color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', sheetColor: '#FFCCCC' },
  YES:  { label: '🛒 Yes',  color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', sheetColor: '#FFE599' },
  DONE: { label: '✓ Done',  color: '#059669', bg: '#ECFDF5', border: '#6EE7B7', sheetColor: '#B7E1CD' },
};

export const SUBMISSION_TYPES = [
  { value: 'Trouble Ticket', label: 'Trouble Ticket', desc: 'Report an issue or problem you are facing.' },
  { value: 'Resolution',     label: 'Resolution',     desc: 'Provide a solution or follow-up for an existing issue.' }
];

// ────────────────────────────────────────
//  Ticket ID Generator
// ────────────────────────────────────────
export function generateTicketId() {
  const now = new Date();
  const yy  = String(now.getFullYear()).slice(2);
  const mm  = String(now.getMonth() + 1).padStart(2, '0');
  const dd  = String(now.getDate()).padStart(2, '0');
  const rnd = String(Math.floor(Math.random() * 9000) + 1000);
  return `UKT-${yy}${mm}${dd}-${rnd}`;
}

// ────────────────────────────────────────
//  Date Utilities
// ────────────────────────────────────────
export function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
}

export function formatDateShort(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

/** Returns true if a YYYY-MM-DD string matches today's local date */
export function isDateToday(dateStr) {
  if (!dateStr) return false;
  return dateStr === todayISO();
}

/** Returns true if an ISO timestamp falls on today */
export function isToday(isoString) {
  if (!isoString) return false;
  const d = new Date(isoString);
  const today = new Date();
  return d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
}

// ────────────────────────────────────────
//  SLA Engine  (3-day resolution target)
// ────────────────────────────────────────
export const SLA_MS = 3 * 24 * 60 * 60 * 1000; // 72 hours

export function getSLAInfo(createdAt) {
  if (!createdAt) {
    return { progress: 0, isOverdue: false, label: '—', color: '#22C55E', remainingMs: SLA_MS, urgency: 'safe' };
  }

  const created     = new Date(createdAt).getTime();
  const elapsedMs   = Date.now() - created;
  const remainingMs = SLA_MS - elapsedMs;
  const progress    = Math.min(Math.max(elapsedMs / SLA_MS, 0), 1);
  const isOverdue   = elapsedMs > SLA_MS;

  const absDiff = Math.abs(remainingMs);
  const days    = Math.floor(absDiff / 86400000);
  const hours   = Math.floor((absDiff % 86400000) / 3600000);
  const mins    = Math.floor((absDiff % 3600000) / 60000);

  let label;
  if (isOverdue) {
    label = days > 0 ? `${days}d ${hours}h overdue` : hours > 0 ? `${hours}h overdue` : `${mins}m overdue`;
  } else {
    label = days > 0 ? `${days}d ${hours}h left` : hours > 0 ? `${hours}h left` : `${mins}m left`;
  }

  const H24 = 24 * 3600 * 1000;
  let urgency = 'safe';
  if (isOverdue)                urgency = 'overdue';
  else if (remainingMs <= H24)  urgency = 'critical'; // due within 24 h
  else if (progress > 0.5)      urgency = 'warning';  // past 50% SLA

  const color = isOverdue        ? '#DC2626'
    : progress > 0.75            ? '#DC2626'
    : progress > 0.5             ? '#F97316'
    : progress > 0.25            ? '#F59E0B'
    :                              '#22C55E';

  return { progress, isOverdue, label, color, remainingMs, urgency };
}

/** SLA due today = 0–24 h remaining */
export function isSLADueToday(createdAt) {
  if (!createdAt) return false;
  const { remainingMs, isOverdue } = getSLAInfo(createdAt);
  if (isOverdue) return false;
  return remainingMs >= 0 && remainingMs <= 24 * 3600 * 1000;
}

/** SLA due tomorrow = 24–48 h remaining */
export function isDueTomorrow(createdAt) {
  if (!createdAt) return false;
  const { remainingMs, isOverdue } = getSLAInfo(createdAt);
  if (isOverdue) return false;
  const H24 = 24 * 3600 * 1000;
  const H48 = 48 * 3600 * 1000;
  return remainingMs > H24 && remainingMs <= H48;
}

/** Admin's Planned Resolution Date matches today */
export function isPlannedForToday(plannedDate) {
  if (!plannedDate) return false;
  // plannedDate is stored as YYYY-MM-DD
  return plannedDate === todayISO();
}

/** Whole days from today until a YYYY-MM-DD date (negative = past) */
export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

/**
 * Purchase follow-up engine.
 * A ticket with Purchase = YES and a planned date "reappears" for the admin
 * when the planned date approaches or has passed.
 * Returns null when the ticket needs no purchase follow-up.
 */
export function getPurchaseDueInfo(ticket) {
  const purchase = (ticket.purchaseRequired || 'NO').toUpperCase();
  if (purchase !== 'YES' || !ticket.plannedDate) return null;

  const days = daysUntil(ticket.plannedDate);
  if (days === null) return null;

  if (days < 0) {
    const n = Math.abs(days);
    return { state: 'overdue', days, label: `${n} day${n > 1 ? 's' : ''} overdue`, color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' };
  }
  if (days === 0) {
    return { state: 'dueToday', days, label: 'Planned date is today', color: '#EA580C', bg: '#FFF7ED', border: '#FDBA74' };
  }
  if (days <= 2) {
    return { state: 'approaching', days, label: `Due in ${days} day${days > 1 ? 's' : ''}`, color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' };
  }
  return { state: 'scheduled', days, label: `Due in ${days} days`, color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' };
}

/** Numeric urgency score for sorting (lower = more urgent) */
export function urgencyScore(ticket) {
  const { urgency } = getSLAInfo(ticket.timestamp || ticket.createdAt);
  const us = { overdue: 0, critical: 1, warning: 2, safe: 3 };
  const ps = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  return (us[urgency] ?? 3) * 10 + (ps[ticket.priority] ?? 3);
}

// ────────────────────────────────────────
//  Stats Computation
// ────────────────────────────────────────
export function computeStats(requests) {
  const total    = requests.length;
  const pending  = requests.filter(r => r.status !== 'Resolved').length;
  const high     = requests.filter(r => r.priority === 'High').length;
  const critical = requests.filter(r => r.priority === 'Critical').length;
  const overdue  = requests.filter(r => {
    const { isOverdue } = getSLAInfo(r.timestamp || r.createdAt);
    return isOverdue && r.status !== 'Resolved';
  }).length;
  const purchaseNeeded = requests.filter(r => (r.purchaseRequired || '').toUpperCase() === 'YES').length;
  const plannedToday   = requests.filter(r => isPlannedForToday(r.plannedDate) && r.status !== 'Resolved').length;
  const dueTomorrow    = requests.filter(r => isDueTomorrow(r.timestamp || r.createdAt) && r.status !== 'Resolved').length;
  const purchaseOverdue = requests.filter(r => {
    const info = getPurchaseDueInfo(r);
    return info && (info.state === 'overdue' || info.state === 'dueToday');
  }).length;
  return { total, pending, high, critical, overdue, purchaseNeeded, plannedToday, dueTomorrow, purchaseOverdue };
}

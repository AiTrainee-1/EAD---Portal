// ════════════════════════════════════════
// EDP HelpDesk – Google Sheets Service
// API calls via Google Apps Script Web App
// ════════════════════════════════════════

const WEB_APP_URL = import.meta.env.VITE_SHEETS_WEB_APP_URL || '';

// The admin username is attached to every write so the backend
// History sheet records WHO made each change.
let currentUser = 'admin';
export function setServiceUser(username) {
  if (username) currentUser = username;
}

// Uses text/plain Content-Type to avoid CORS preflight with Google Apps Script
async function postToSheets(payload) {
  if (!WEB_APP_URL) {
    console.warn('[Sheets] VITE_SHEETS_WEB_APP_URL not set.');
    return { error: 'Web App URL not configured.' };
  }
  const response = await fetch(WEB_APP_URL, {
    method:   'POST',
    redirect: 'follow',
    headers:  { 'Content-Type': 'text/plain;charset=utf-8' },
    body:     JSON.stringify({ updatedBy: currentUser, ...payload })
  });
  let data;
  try {
    data = await response.json();
  } catch {
    const err = new Error('Backend returned a non-JSON response. Redeploy Code.gs as a Web App (access: Anyone).');
    err.code = 'BACKEND_OUTDATED';
    throw err;
  }
  // Surface backend errors (e.g. PURCHASE_PENDING guard) to callers
  if (data && data.error) {
    const err = new Error(data.message || data.error);
    err.code = /Unknown POST action|Unknown GET action|Unknown action/i.test(String(data.error))
      ? 'BACKEND_OUTDATED'
      : data.error;
    throw err;
  }
  return data;
}

/**
 * Try the modern quick action first; if the deployed Apps Script is an
 * older version that doesn't know the action, retry through the legacy
 * multi-field 'updateRequest' action which all versions support.
 */
async function postWithLegacyFallback(payload, legacyUpdates) {
  try {
    return await postToSheets(payload);
  } catch (err) {
    if (err.code === 'BACKEND_OUTDATED' && legacyUpdates) {
      return postToSheets({ action: 'updateRequest', ticketId: payload.ticketId, ...legacyUpdates });
    }
    throw err;
  }
}

async function getFromSheets(params = {}) {
  if (!WEB_APP_URL) {
    console.warn('[Sheets] VITE_SHEETS_WEB_APP_URL not set.');
    return { error: 'Web App URL not configured.' };
  }
  const qs  = new URLSearchParams(params).toString();
  const url = qs ? `${WEB_APP_URL}?${qs}` : WEB_APP_URL;
  const response = await fetch(url, { redirect: 'follow' });
  return response.json();
}

// ── Public API ──

/** Fetch all active (Sheet1) requests */
export async function fetchRequests() {
  const data = await getFromSheets({ action: 'getRequests' });
  return data.requests || [];
}

/** Fetch completed (Sheet2) requests */
export async function fetchCompleted() {
  const data = await getFromSheets({ action: 'getCompleted' });
  return data.requests || [];
}

/** Fetch the change history (audit trail); pass a ticketId to filter */
export async function fetchHistory(ticketId) {
  const params = { action: 'getHistory' };
  if (ticketId) params.ticketId = ticketId;
  const data = await getFromSheets(params);
  return data.history || [];
}

/** Submit a new helpdesk request */
export async function submitRequest(requestData) {
  return postToSheets({ action: 'addRequest', ...requestData });
}

/**
 * Update admin-editable fields on an active request.
 * (remarks, purchaseRequired, plannedDate, status)
 */
export async function updateRequestDetails(ticketId, updates) {
  return postToSheets({ action: 'updateRequest', ticketId, ...updates });
}

/**
 * Mark a request as completed - moves to Sheet2, sets Actual Date.
 * Throws with err.code === 'PURCHASE_PENDING' when the backend blocks
 * completion because a purchase is still pending.
 */
export async function completeRequest(ticketId, extras = {}) {
  return postToSheets({ action: 'completeRequest', ticketId, ...extras });
}

/** Quick status update only */
export async function updateRequestStatus(ticketId, status) {
  return postWithLegacyFallback({ action: 'updateStatus', ticketId, status }, { status });
}

/** Quick purchase-status update (NO / YES / DONE) */
export async function updatePurchaseStatus(ticketId, purchaseRequired) {
  return postWithLegacyFallback({ action: 'updatePurchase', ticketId, purchaseRequired }, { purchaseRequired });
}

/** Quick planned-date update (YYYY-MM-DD) */
export async function updatePlannedDate(ticketId, plannedDate) {
  return postWithLegacyFallback({ action: 'updatePlannedDate', ticketId, plannedDate }, { plannedDate });
}

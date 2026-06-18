// ════════════════════════════════════════
// EDP HelpDesk – Google Sheets Service
// API calls via Google Apps Script Web App
// ════════════════════════════════════════

const WEB_APP_URL = import.meta.env.VITE_SHEETS_WEB_APP_URL || '';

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
    body:     JSON.stringify(payload)
  });
  return response.json();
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

/** Mark a request as completed - moves to Sheet2, sets Actual Date */
export async function completeRequest(ticketId, extras = {}) {
  return postToSheets({ action: 'completeRequest', ticketId, ...extras });
}

/** Quick status update only */
export async function updateRequestStatus(ticketId, status) {
  return postToSheets({ action: 'updateStatus', ticketId, status });
}

/** Quick purchase-status update (NO / YES / DONE) */
export async function updatePurchaseStatus(ticketId, purchaseRequired) {
  return postToSheets({ action: 'updatePurchase', ticketId, purchaseRequired });
}


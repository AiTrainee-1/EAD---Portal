// ═══════════════════════════════════════════════════════════════════
//  EDP HelpDesk – Google Apps Script  (v2 — lifecycle + history)
//  Spreadsheet: "EDP HelpDesk - Data"
//  Sheet1 = Active Requests | Sheet2 = Completed | History = Audit trail
//
//  SETUP:
//  1. Open your Google Spreadsheet  →  Extensions > Apps Script
//  2. Paste this file, click Save
//  3. Deploy > New Deployment > Web App
//     Execute as : Me (your account)
//     Who has access : Anyone
//  4. Copy Web App URL → paste in .env as VITE_SHEETS_WEB_APP_URL
//
//  ⚠ AFTER EVERY EDIT: Deploy > Manage Deployments > Edit > New Version
//
//  COLUMNS (matches your existing "Automated Helpdesk CBX" layout —
//  two new columns O/P are appended, existing data is untouched):
//  Ticket ID | Timestamp | Submission Type | Name | Email |
//  Contact No | Department | Issue | Problem Status |
//  Remarks/Details | Priority Level | Purchase Required |
//  Planned Date | Actual Date | Last Updated | Updated By
// ═══════════════════════════════════════════════════════════════════

var SHEET1  = 'Sheet1';
var SHEET2  = 'Sheet2';
var HISTORY = 'History';

// ── Column definitions (0-based index) ──
var COL = {
  TICKET_ID:    0,
  TIMESTAMP:    1,
  SUBMISSION:   2,
  NAME:         3,
  EMAIL:        4,
  CONTACT:      5,
  DEPARTMENT:   6,
  ISSUE:        7,
  STATUS:       8,
  REMARKS:      9,
  PRIORITY:     10,
  PURCHASE_REQ: 11,
  PLANNED_DATE: 12,
  ACTUAL_DATE:  13,
  LAST_UPDATED: 14,
  UPDATED_BY:   15
};

var HEADERS = [
  'Ticket ID',         // A
  'Timestamp',         // B
  'Submission Type',   // C
  'Name',              // D
  'Email',             // E
  'Contact No',        // F
  'Department',        // G
  'Issue',             // H
  'Problem Status',    // I
  'Remarks/Details',   // J
  'Priority Level',    // K
  'Purchase Required', // L
  'Planned Date',      // M
  'Actual Date',       // N
  'Last Updated',      // O  (new in v2)
  'Updated By'         // P  (new in v2)
];

var HISTORY_HEADERS = ['Timestamp', 'Ticket ID', 'Action', 'Field', 'Old Value', 'New Value', 'Updated By'];

// ────────────────────────────────────────────────
//  Core helpers
// ────────────────────────────────────────────────
function respond(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    var hRange = sheet.getRange(1, 1, 1, HEADERS.length);
    hRange.setValues([HEADERS]);
    hRange.setBackground('#009EC3');
    hRange.setFontColor('#FFFFFF');
    hRange.setFontWeight('bold');
    hRange.setFontFamily('Arial');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1,  130); // Ticket ID
    sheet.setColumnWidth(2,  160); // Timestamp
    sheet.setColumnWidth(3,  120); // Submission Type
    sheet.setColumnWidth(4,  130); // Name
    sheet.setColumnWidth(5,  180); // Email
    sheet.setColumnWidth(6,   90); // Contact No
    sheet.setColumnWidth(7,  120); // Department
    sheet.setColumnWidth(8,  280); // Issue
    sheet.setColumnWidth(9,  100); // Problem Status
    sheet.setColumnWidth(10, 200); // Remarks/Details
    sheet.setColumnWidth(11, 100); // Priority Level
    sheet.setColumnWidth(12, 130); // Purchase Required
    sheet.setColumnWidth(13, 110); // Planned Date
    sheet.setColumnWidth(14, 110); // Actual Date
    sheet.setColumnWidth(15, 160); // Last Updated
    sheet.setColumnWidth(16, 110); // Updated By
  } else {
    // Sheet exists – verify header row is present.
    var firstCell = sheet.getRange(1, 1).getValue();
    if (String(firstCell).trim() !== 'Ticket ID') {
      sheet.insertRowBefore(1);
      var hRange2 = sheet.getRange(1, 1, 1, HEADERS.length);
      hRange2.setValues([HEADERS]);
      hRange2.setBackground('#009EC3');
      hRange2.setFontColor('#FFFFFF');
      hRange2.setFontWeight('bold');
      hRange2.setFontFamily('Arial');
      sheet.setFrozenRows(1);
    }
    // v2 migration: add the two new header cells if they're missing
    if (String(sheet.getRange(1, COL.LAST_UPDATED + 1).getValue()).trim() !== 'Last Updated') {
      sheet.getRange(1, COL.LAST_UPDATED + 1, 1, 2)
        .setValues([['Last Updated', 'Updated By']])
        .setBackground('#009EC3').setFontColor('#FFFFFF')
        .setFontWeight('bold').setFontFamily('Arial');
    }
  }
  return sheet;
}

function getHistorySheet() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(HISTORY);
  if (!sheet) {
    sheet = ss.insertSheet(HISTORY);
    var hRange = sheet.getRange(1, 1, 1, HISTORY_HEADERS.length);
    hRange.setValues([HISTORY_HEADERS]);
    hRange.setBackground('#0D1B2A');
    hRange.setFontColor('#FFFFFF');
    hRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(2, 130);
    sheet.setColumnWidth(3, 100);
    sheet.setColumnWidth(4, 140);
    sheet.setColumnWidth(5, 180);
    sheet.setColumnWidth(6, 180);
    sheet.setColumnWidth(7, 110);
  }
  return sheet;
}

function toDateStr(v) {
  if (!v) return '';
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(v);
}

function rowToObject(row) {
  return {
    ticketId:        row[COL.TICKET_ID]    || '',
    timestamp:       row[COL.TIMESTAMP]    ? new Date(row[COL.TIMESTAMP]).toISOString() : '',
    submissionType:  row[COL.SUBMISSION]   || '',
    name:            row[COL.NAME]         || '',
    email:           row[COL.EMAIL]        || '',
    contactNumber:   row[COL.CONTACT]      || '',
    department:      row[COL.DEPARTMENT]   || '',
    issue:           row[COL.ISSUE]        || '',
    status:          row[COL.STATUS]       || 'Open',
    remarks:         row[COL.REMARKS]      || '',
    priority:        row[COL.PRIORITY]     || '',
    purchaseRequired: String(row[COL.PURCHASE_REQ] || 'NO').toUpperCase(),
    plannedDate:     toDateStr(row[COL.PLANNED_DATE]),
    actualDate:      toDateStr(row[COL.ACTUAL_DATE]),
    lastUpdated:     row[COL.LAST_UPDATED] ? new Date(row[COL.LAST_UPDATED]).toISOString() : '',
    updatedBy:       row[COL.UPDATED_BY]   || ''
  };
}

function findRow(sheet, ticketId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var ids = sheet.getRange(2, COL.TICKET_ID + 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(ticketId).trim()) return i + 2;
  }
  return -1;
}

// ── History logging: every important action lands here ──
function logHistory(ticketId, action, field, oldVal, newVal, by) {
  getHistorySheet().appendRow([
    new Date(),
    ticketId || '',
    action   || '',
    field    || '',
    oldVal === undefined || oldVal === null ? '' : String(oldVal),
    newVal === undefined || newVal === null ? '' : String(newVal),
    by || 'admin'
  ]);
}

// Update one cell + log the change (only when the value actually changed)
function setTracked(sheet, rowNum, colIdx, fieldName, newVal, ticketId, by) {
  var cell   = sheet.getRange(rowNum, colIdx + 1);
  var oldVal = colIdx === COL.PLANNED_DATE || colIdx === COL.ACTUAL_DATE
    ? toDateStr(cell.getValue())
    : String(cell.getValue());
  var next = newVal === undefined || newVal === null ? '' : String(newVal);
  if (oldVal === next) return false;
  cell.setValue(next);
  if (colIdx === COL.PURCHASE_REQ) colorPurchaseCell(sheet, rowNum, next);
  logHistory(ticketId, 'UPDATE', fieldName, oldVal, next, by);
  return true;
}

function stampUpdated(sheet, rowNum, by) {
  sheet.getRange(rowNum, COL.LAST_UPDATED + 1).setValue(new Date());
  sheet.getRange(rowNum, COL.UPDATED_BY + 1).setValue(by || 'admin');
}

// ────────────────────────────────────────────────
//  GET – Read operations
// ────────────────────────────────────────────────
function doGet(e) {
  var action = (e.parameter && e.parameter.action) || 'getRequests';
  try {
    if (action === 'getRequests')  return respond(getRequests());
    if (action === 'getCompleted') return respond(getCompleted());
    if (action === 'getHistory')   return respond(getHistory(e.parameter.ticketId));
    return respond({ error: 'Unknown GET action: ' + action });
  } catch (err) {
    return respond({ error: err.message });
  }
}

// ────────────────────────────────────────────────
//  POST – Write operations (serialized with a lock)
// ────────────────────────────────────────────────
function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); }
  catch (err) { return respond({ error: 'Invalid JSON payload' }); }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return respond({ error: 'Server busy, please retry.' });
  }

  try {
    var a  = data.action;
    if (a === 'addRequest')        return respond(addRequest(data));
    if (a === 'updateRequest')     return respond(updateRequest(data));
    if (a === 'completeRequest')   return respond(completeRequest(data));
    if (a === 'updateStatus')      return respond(updateStatus(data));
    if (a === 'updatePurchase')    return respond(updatePurchase(data));
    if (a === 'updatePlannedDate') return respond(updatePlannedDate(data));
    return respond({ error: 'Unknown POST action: ' + a });
  } catch (err) {
    return respond({ error: err.message });
  } finally {
    lock.releaseLock();
  }
}

// ────────────────────────────────────────────────
//  READ: Active requests (Sheet1)
// ────────────────────────────────────────────────
function getRequests() {
  var sheet   = getOrCreateSheet(SHEET1);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { requests: [] };

  var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  var requests = values
    .filter(function(r) { return r[COL.TICKET_ID] !== ''; })
    .map(rowToObject);

  return { requests: requests };
}

// ────────────────────────────────────────────────
//  READ: Completed requests (Sheet2)
// ────────────────────────────────────────────────
function getCompleted() {
  var sheet   = getOrCreateSheet(SHEET2);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { requests: [] };

  var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  var requests = values
    .filter(function(r) { return r[COL.TICKET_ID] !== ''; })
    .map(rowToObject);

  return { requests: requests };
}

// ────────────────────────────────────────────────
//  READ: History (optionally filtered by ticketId)
// ────────────────────────────────────────────────
function getHistory(ticketId) {
  var sheet   = getHistorySheet();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { history: [] };

  var values  = sheet.getRange(2, 1, lastRow - 1, HISTORY_HEADERS.length).getValues();
  var history = [];
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (ticketId && String(r[1]).trim() !== String(ticketId).trim()) continue;
    history.push({
      timestamp: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      ticketId:  String(r[1]),
      action:    String(r[2]),
      field:     String(r[3]),
      oldValue:  String(r[4]),
      newValue:  String(r[5]),
      updatedBy: String(r[6])
    });
  }
  history.reverse(); // newest first
  return { history: history };
}

// ────────────────────────────────────────────────
//  WRITE: Add new request → Sheet1
// ────────────────────────────────────────────────
function addRequest(data) {
  var sheet = getOrCreateSheet(SHEET1);
  var now   = new Date();

  var row = [
    data.ticketId       || '',  // A – Ticket ID
    now,                        // B – Timestamp (request date, set by server)
    data.submissionType || '',  // C – Submission Type
    data.name           || '',  // D – Name
    data.email          || '',  // E – Email
    data.contactNumber  || '',  // F – Contact No
    data.department     || '',  // G – Department
    data.issue          || '',  // H – Issue
    'Open',                     // I – Problem Status
    '',                         // J – Remarks/Details
    data.priority       || '',  // K – Priority Level
    'NO',                       // L – Purchase Required
    '',                         // M – Planned Date
    '',                         // N – Actual Date
    now,                        // O – Last Updated
    'system'                    // P – Updated By
  ];

  sheet.appendRow(row);

  // Colour-code by priority
  var lastRow = sheet.getLastRow();
  var colors  = { Critical: '#FEE2E2', High: '#FFF7ED', Medium: '#FFFBEB', Low: '#F0FDF4' };
  var bg      = colors[data.priority] || '#FFFFFF';
  sheet.getRange(lastRow, 1, 1, HEADERS.length).setBackground(bg);
  colorPurchaseCell(sheet, lastRow, 'NO');

  logHistory(data.ticketId, 'CREATED', 'Problem Status', '', 'Open', data.name || 'employee');
  return { success: true, ticketId: data.ticketId };
}

// ────────────────────────────────────────────────
//  WRITE: Update admin fields (Remarks, Purchase, Planned Date, Status)
// ────────────────────────────────────────────────
function updateRequest(data) {
  var sheet  = getOrCreateSheet(SHEET1);
  var rowNum = findRow(sheet, data.ticketId);
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };
  var by = data.updatedBy || 'admin';

  if (data.remarks          !== undefined) setTracked(sheet, rowNum, COL.REMARKS,      'Remarks/Details',   data.remarks, data.ticketId, by);
  if (data.purchaseRequired !== undefined) setTracked(sheet, rowNum, COL.PURCHASE_REQ, 'Purchase Required', String(data.purchaseRequired).toUpperCase(), data.ticketId, by);
  if (data.plannedDate      !== undefined) setTracked(sheet, rowNum, COL.PLANNED_DATE, 'Planned Date',      data.plannedDate, data.ticketId, by);
  if (data.status           !== undefined) setTracked(sheet, rowNum, COL.STATUS,       'Problem Status',    data.status, data.ticketId, by);

  stampUpdated(sheet, rowNum, by);
  return { success: true };
}

// ────────────────────────────────────────────────
//  WRITE: Complete request – lifecycle-guarded move Sheet1 → Sheet2
//  A ticket with a pending purchase (YES) CANNOT be solved: the purchase
//  must first be marked DONE (bought & delivered) or NO (not needed).
// ────────────────────────────────────────────────
function completeRequest(data) {
  var sheet1 = getOrCreateSheet(SHEET1);
  var sheet2 = getOrCreateSheet(SHEET2);
  var rowNum = findRow(sheet1, data.ticketId);
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };
  var by = data.updatedBy || 'admin';

  // Apply final field values sent with the completion
  if (data.remarks          !== undefined) setTracked(sheet1, rowNum, COL.REMARKS,      'Remarks/Details',   data.remarks, data.ticketId, by);
  if (data.plannedDate      !== undefined) setTracked(sheet1, rowNum, COL.PLANNED_DATE, 'Planned Date',      data.plannedDate, data.ticketId, by);
  if (data.purchaseRequired !== undefined) setTracked(sheet1, rowNum, COL.PURCHASE_REQ, 'Purchase Required', String(data.purchaseRequired).toUpperCase(), data.ticketId, by);

  // ── Lifecycle guard ──
  var purchase = String(sheet1.getRange(rowNum, COL.PURCHASE_REQ + 1).getValue()).toUpperCase();
  if (purchase === 'YES') {
    return {
      error: 'PURCHASE_PENDING',
      message: 'Purchase is still pending for this ticket. Mark the purchase as Done (or No) before solving.'
    };
  }

  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  setTracked(sheet1, rowNum, COL.STATUS,      'Problem Status', 'Resolved', data.ticketId, by);
  setTracked(sheet1, rowNum, COL.ACTUAL_DATE, 'Actual Date',    today,      data.ticketId, by);
  stampUpdated(sheet1, rowNum, by);

  // Move to Sheet2
  var row = sheet1.getRange(rowNum, 1, 1, HEADERS.length).getValues()[0];
  sheet2.appendRow(row);
  var newRow2 = sheet2.getLastRow();
  sheet2.getRange(newRow2, 1, 1, HEADERS.length).setBackground('#ECFDF5');
  sheet2.getRange(newRow2, COL.STATUS + 1).setFontColor('#059669').setFontWeight('bold');
  colorPurchaseCell(sheet2, newRow2, row[COL.PURCHASE_REQ] || 'NO');
  sheet1.deleteRow(rowNum);

  logHistory(data.ticketId, 'SOLVED', 'Sheet', 'Sheet1', 'Sheet2', by);
  return { success: true, actualDate: today };
}

// ────────────────────────────────────────────────
//  WRITE: Quick single-field updates
// ────────────────────────────────────────────────
function updateStatus(data) {
  var sheet  = getOrCreateSheet(SHEET1);
  var rowNum = findRow(sheet, data.ticketId);
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };
  var by = data.updatedBy || 'admin';
  setTracked(sheet, rowNum, COL.STATUS, 'Problem Status', data.status || 'Open', data.ticketId, by);
  stampUpdated(sheet, rowNum, by);
  return { success: true };
}

function updatePurchase(data) {
  var sheet  = getOrCreateSheet(SHEET1);
  var rowNum = findRow(sheet, data.ticketId);
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };
  var by = data.updatedBy || 'admin';
  setTracked(sheet, rowNum, COL.PURCHASE_REQ, 'Purchase Required', String(data.purchaseRequired || 'NO').toUpperCase(), data.ticketId, by);
  stampUpdated(sheet, rowNum, by);
  return { success: true };
}

function updatePlannedDate(data) {
  var sheet  = getOrCreateSheet(SHEET1);
  var rowNum = findRow(sheet, data.ticketId);
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };
  var by = data.updatedBy || 'admin';
  setTracked(sheet, rowNum, COL.PLANNED_DATE, 'Planned Date', data.plannedDate || '', data.ticketId, by);
  stampUpdated(sheet, rowNum, by);
  return { success: true };
}

// ────────────────────────────────────────────────
//  HELPER: Color the Purchase Required cell
//  NO → Red #FFCCCC | YES → Amber #FFE599 | DONE → Green #B7E1CD
// ────────────────────────────────────────────────
function colorPurchaseCell(sheet, rowNum, value) {
  var colors = {
    'NO':       '#FFCCCC',
    'YES':      '#FFE599',
    'RECEIVED': '#9FC5E8',
    'DONE':     '#B7E1CD'
  };
  var bg = colors[String(value).toUpperCase()] || '#FFFFFF';
  sheet.getRange(rowNum, COL.PURCHASE_REQ + 1).setBackground(bg);
}

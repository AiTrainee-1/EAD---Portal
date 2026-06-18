// ═══════════════════════════════════════════════════════════════════
//  EDP HelpDesk – Google Apps Script
//  Spreadsheet: "EDP HelpDesk - Data"
//  Sheet1 = Active Requests  |  Sheet2 = Completed Requests
//
//  SETUP:
//  1. Open your Google Spreadsheet  →  Extensions > Apps Script
//  2. Paste this file, click Save
//  3. Deploy > New Deployment > Web App
//     Execute as : Me (your account)
//     Who has access : Anyone
//  4. Copy Web App URL → paste in .env as VITE_SHEETS_WEB_APP_URL
//
//  COLUMNS (matches your existing "Automated Helpdesk CBX" layout):
//  Ticket ID | Timestamp | Submission Type | Name | Email |
//  Contact No | Department | Issue | Problem Status |
//  Remarks/Details | Priority Level | Purchase Required |
//  Planned Date | Actual Date
// ═══════════════════════════════════════════════════════════════════

var SHEET1 = 'Sheet1';
var SHEET2 = 'Sheet2';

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
  ACTUAL_DATE:  13
};

var HEADERS = [
  'Ticket ID',       // A
  'Timestamp',       // B  (टाइमस्टैंप)
  'Submission Type', // C
  'Name',            // D
  'Email',           // E
  'Contact No',      // F
  'Department',      // G
  'Issue',           // H
  'Problem Status',  // I
  'Remarks/Details', // J
  'Priority Level',  // K
  'Purchase Required', // L
  'Planned Date',    // M
  'Actual Date'      // N
];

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
    // Set column widths to match the CBX sheet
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
  } else {
    // Sheet exists – verify header row is present.
    // If A1 is not 'Ticket ID', data is in row 1 with no headers.
    // Insert a header row above so all data shifts to row 2+.
    var firstCell = sheet.getRange(1, 1).getValue();
    if (String(firstCell).trim() !== 'Ticket ID') {
      sheet.insertRowBefore(1);
      var hRange = sheet.getRange(1, 1, 1, HEADERS.length);
      hRange.setValues([HEADERS]);
      hRange.setBackground('#009EC3');
      hRange.setFontColor('#FFFFFF');
      hRange.setFontWeight('bold');
      hRange.setFontFamily('Arial');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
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
    purchaseRequired: row[COL.PURCHASE_REQ] || 'NO',
    plannedDate:     row[COL.PLANNED_DATE] ? new Date(row[COL.PLANNED_DATE]).toISOString().split('T')[0] : '',
    actualDate:      row[COL.ACTUAL_DATE]  ? new Date(row[COL.ACTUAL_DATE]).toISOString().split('T')[0] : ''
  };
}

// ────────────────────────────────────────────────
//  GET – Read operations
// ────────────────────────────────────────────────
function doGet(e) {
  var action = (e.parameter && e.parameter.action) || 'getRequests';
  try {
    if (action === 'getRequests')  return respond(getRequests());
    if (action === 'getCompleted') return respond(getCompleted());
    return respond({ error: 'Unknown GET action: ' + action });
  } catch (err) {
    return respond({ error: err.message });
  }
}

// ────────────────────────────────────────────────
//  POST – Write operations
// ────────────────────────────────────────────────
function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); }
  catch (err) { return respond({ error: 'Invalid JSON payload' }); }

  try {
    var a = data.action;
    if (a === 'addRequest')       return respond(addRequest(data));
    if (a === 'updateRequest')    return respond(updateRequest(data));
    if (a === 'completeRequest')  return respond(completeRequest(data));
    if (a === 'updateStatus')     return respond(updateStatus(data));
    if (a === 'updatePurchase')   return respond(updatePurchase(data));
    return respond({ error: 'Unknown POST action: ' + a });
  } catch (err) {
    return respond({ error: err.message });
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
//  WRITE: Add new request → Sheet1
// ────────────────────────────────────────────────
function addRequest(data) {
  var sheet = getOrCreateSheet(SHEET1);
  var now   = new Date();

  var row = [
    data.ticketId       || '',  // A – Ticket ID
    now,                        // B – Timestamp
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
    ''                          // N – Actual Date
  ];

  sheet.appendRow(row);

  // Colour-code by priority
  var lastRow = sheet.getLastRow();
  var colors  = { Critical: '#FEE2E2', High: '#FFF7ED', Medium: '#FFFBEB', Low: '#F0FDF4' };
  var bg      = colors[data.priority] || '#FFFFFF';
  sheet.getRange(lastRow, 1, 1, HEADERS.length).setBackground(bg);

  // Colour purchase cell (default NO = red)
  colorPurchaseCell(sheet, lastRow, 'NO');

  return { success: true, ticketId: data.ticketId };
}

// ────────────────────────────────────────────────
//  WRITE: Update admin fields (Remarks, Purchase Required, Planned Date, Status)
// ────────────────────────────────────────────────
function updateRequest(data) {
  var sheet    = getOrCreateSheet(SHEET1);
  var lastRow  = sheet.getLastRow();
  if (lastRow <= 1) return { error: 'No active requests.' };

  var ids    = sheet.getRange(2, COL.TICKET_ID + 1, lastRow - 1, 1).getValues();
  var rowNum = -1;
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0] === data.ticketId) { rowNum = i + 2; break; }
  }
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };

  if (data.remarks         !== undefined) sheet.getRange(rowNum, COL.REMARKS      + 1).setValue(data.remarks);
  if (data.purchaseRequired !== undefined) {
    sheet.getRange(rowNum, COL.PURCHASE_REQ + 1).setValue(data.purchaseRequired);
    colorPurchaseCell(sheet, rowNum, data.purchaseRequired);
  }
  if (data.plannedDate      !== undefined) sheet.getRange(rowNum, COL.PLANNED_DATE + 1).setValue(data.plannedDate);
  if (data.status           !== undefined) sheet.getRange(rowNum, COL.STATUS       + 1).setValue(data.status);

  return { success: true };
}

// ────────────────────────────────────────────────
//  WRITE: Complete request – move Sheet1 → Sheet2, set Actual Date
// ────────────────────────────────────────────────
function completeRequest(data) {
  var sheet1   = getOrCreateSheet(SHEET1);
  var sheet2   = getOrCreateSheet(SHEET2);
  var lastRow1 = sheet1.getLastRow();
  if (lastRow1 <= 1) return { error: 'No active requests.' };

  var values = sheet1.getRange(2, 1, lastRow1 - 1, HEADERS.length).getValues();
  var tgtIdx = -1;
  for (var i = 0; i < values.length; i++) {
    if (values[i][COL.TICKET_ID] === data.ticketId) { tgtIdx = i; break; }
  }
  if (tgtIdx === -1) return { error: 'Ticket not found: ' + data.ticketId };

  var row      = values[tgtIdx].slice(); // copy
  var rowNum   = tgtIdx + 2;
  var today    = new Date().toISOString().split('T')[0];

  // Fill completion fields
  row[COL.STATUS]        = 'Resolved';
  row[COL.ACTUAL_DATE]   = today;
  if (data.remarks)         row[COL.REMARKS]      = data.remarks;
  if (data.purchaseRequired) row[COL.PURCHASE_REQ] = data.purchaseRequired;
  if (data.plannedDate)     row[COL.PLANNED_DATE]  = data.plannedDate;

  // Add to Sheet2
  sheet2.appendRow(row);
  var newRow2 = sheet2.getLastRow();
  sheet2.getRange(newRow2, 1, 1, HEADERS.length).setBackground('#ECFDF5');
  sheet2.getRange(newRow2, COL.STATUS + 1).setFontColor('#059669').setFontWeight('bold');
  colorPurchaseCell(sheet2, newRow2, row[COL.PURCHASE_REQ] || 'NO');

  // Delete from Sheet1
  sheet1.deleteRow(rowNum);

  return { success: true };
}

// ────────────────────────────────────────────────
//  WRITE: Quick status update only
// ────────────────────────────────────────────────
function updateStatus(data) {
  var sheet   = getOrCreateSheet(SHEET1);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { error: 'No active requests.' };

  var ids    = sheet.getRange(2, COL.TICKET_ID + 1, lastRow - 1, 1).getValues();
  var rowNum = -1;
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0] === data.ticketId) { rowNum = i + 2; break; }
  }
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };

  sheet.getRange(rowNum, COL.STATUS + 1).setValue(data.status || 'Open');

  return { success: true };
}

// ────────────────────────────────────────────────
//  WRITE: Quick purchase status update (NO / YES / DONE)
// ────────────────────────────────────────────────
function updatePurchase(data) {
  var sheet   = getOrCreateSheet(SHEET1);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { error: 'No active requests.' };

  var ids    = sheet.getRange(2, COL.TICKET_ID + 1, lastRow - 1, 1).getValues();
  var rowNum = -1;
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0] === data.ticketId) { rowNum = i + 2; break; }
  }
  if (rowNum === -1) return { error: 'Ticket not found: ' + data.ticketId };

  sheet.getRange(rowNum, COL.PURCHASE_REQ + 1).setValue(data.purchaseRequired);
  colorPurchaseCell(sheet, rowNum, data.purchaseRequired);

  return { success: true };
}

// ────────────────────────────────────────────────
//  HELPER: Color the Purchase Required cell
//  NO → Red #FFCCCC  |  YES → Amber #FFE599
//  RECEIVED → Blue #9FC5E8  |  DONE → Green #B7E1CD
// ────────────────────────────────────────────────
function colorPurchaseCell(sheet, rowNum, value) {
  var colors = {
    'NO':       '#FFCCCC',   // Red   — not needed
    'YES':      '#FFE599',   // Amber — pending purchase
    'RECEIVED': '#9FC5E8',   // Blue  — item received
    'DONE':     '#B7E1CD'    // Green — completed
  };
  var bg = colors[String(value).toUpperCase()] || '#FFFFFF';
  sheet.getRange(rowNum, COL.PURCHASE_REQ + 1).setBackground(bg);
}

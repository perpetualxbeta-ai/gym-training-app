/**
 * Saves the gym app's workout log in this spreadsheet, in a tab named "App log".
 * It never reads or changes any other tab. Setup steps are in the app's README.
 *
 * @OnlyCurrentDoc
 */

// Replace with 16 or more random letters and numbers, and enter the same key in the app.
// Anyone with the web app's address and this key can read and change the "App log" tab.
const KEY = 'PASTE-A-KEY-HERE';

const TAB = 'App log';
const HEADER = ['Date', 'Workout', 'Muscle group', 'Exercise', 'Sets', 'Remarks', 'App data'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const request = JSON.parse(e.postData.contents);
    if (KEY.length < 16 || KEY.startsWith('PASTE') || request.key !== KEY) {
      return reply({ ok: false, error: 'key' });
    }
    lock.waitLock(20000);
    const sheet = openTab();
    if (request.action === 'load') return reply({ ok: true, rows: readRows(sheet) });
    if (request.action === 'save') {
      // Only the days that were sent are replaced. All others stay as they are.
      const dates = new Set(request.dates);
      const rows = readRows(sheet)
        .filter((row) => !dates.has(row[0]))
        .concat(request.rows)
        .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
      writeRows(sheet, rows);
      return reply({ ok: true });
    }
    return reply({ ok: false, error: 'action' });
  } catch (error) {
    return reply({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function openTab() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const existing = book.getSheetByName(TAB);
  if (existing) return existing;
  // Added at the end, so your own tabs keep their places.
  const sheet = book.insertSheet(TAB, book.getSheets().length);
  sheet.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.hideColumns(HEADER.length);
  return sheet;
}

function readRows(sheet) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return [];
  return sheet
    .getRange(2, 1, count, HEADER.length)
    .getDisplayValues()
    .filter((row) => row.some((cell) => cell !== ''));
}

function writeRows(sheet, rows) {
  const before = sheet.getLastRow() - 1;
  if (rows.length > 0) {
    const missing = rows.length + 1 - sheet.getMaxRows();
    if (missing > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missing);
    sheet
      .getRange(2, 1, rows.length, HEADER.length)
      .setNumberFormat('@')
      .setValues(rows.map((row) => row.map(asText)));
  }
  // Written first and trimmed after, so a failure partway never leaves the tab empty.
  if (before > rows.length) {
    sheet.getRange(rows.length + 2, 1, before - rows.length, HEADER.length).clearContent();
  }
}

/** A leading apostrophe keeps text such as "=2 plates" from becoming a formula. */
function asText(value) {
  const text = String(value);
  return /^[=+'-]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

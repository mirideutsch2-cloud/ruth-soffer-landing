/** @OnlyCurrentDoc */
// Lives in Ruth's Google Sheet (Extensions > Apps Script), deployed as a web app.
// Every enquiry from the site's form becomes one row in the tab below.
// The web app address is private: keep it only in Cloudflare, never in this repo.
const TAB = "פניות";
const HEADERS = ["תאריך ושעה", "שם", "טלפון", "טיפול"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse(e.postData.contents);
    if (!d.name || !d.phone || !d.kind) throw new Error("missing details");
    const sheet = leadsTab();
    sheet.appendRow([new Date(), asText(d.name), asText(d.phone), asText(d.kind)]);
    sheet.getRange(sheet.getLastRow(), 1).setNumberFormat("dd/mm/yyyy hh:mm");
    return answer({ ok: true });
  } catch (err) {
    console.error(err);
    return answer({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// The admin panel asks where the sheet is. The address opens only for people Ruth shared it with.
function doGet() {
  return answer({ ok: true, url: SpreadsheetApp.getActiveSpreadsheet().getUrl() });
}

function leadsTab() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const found = book.getSheetByName(TAB);
  if (found) return found;
  book.setSpreadsheetTimeZone("Asia/Jerusalem");
  const sheet = book.insertSheet(TAB, 0);
  sheet.setRightToLeft(true);
  sheet.appendRow(HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  sheet.setColumnWidths(1, HEADERS.length, 170);
  return sheet;
}

// The leading apostrophe keeps a phone's first 0, and stops text like "=..." from running as a formula.
function asText(v) {
  return "'" + String(v);
}

function answer(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

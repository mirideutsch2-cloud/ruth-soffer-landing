/** @OnlyCurrentDoc */
// Lives in Ruth's Google Sheet (Extensions > Apps Script), deployed as a web app.
// Every enquiry from the site's form becomes one row in the tab below, and a mail to the sheet's owner (Ruth).
// The web app address is private: keep it only in Cloudflare, never in this repo.
const TAB = "פניות";
const HEADERS = ["תאריך ושעה", "שם", "טלפון", "טיפול"];

// Run this once by hand after pasting the code: Google asks to allow sending mail, and a test mail arrives.
// It stays first, so it is the function that the Run button picks.
function testMail() {
  sendLeadMail({ name: "בדיקה", phone: "050-0000000", kind: "בדיקת מייל" });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let d, dateCell;
  try {
    lock.waitLock(10000);
    d = JSON.parse(e.postData.contents);
    if (!d.name || !d.phone || !d.kind) throw new Error("missing details");
    const sheet = leadsTab();
    sheet.appendRow([new Date(), asText(d.name), asText(d.phone), asText(d.kind)]);
    dateCell = sheet.getRange(sheet.getLastRow(), 1);
    dateCell.setNumberFormat("dd/mm/yyyy hh:mm");
  } catch (err) {
    console.error(err);
    return answer({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }

  // The row is already saved, so a mail that fails never fails the enquiry: it is marked on the row instead.
  try {
    sendLeadMail(d);
  } catch (err) {
    console.error(err);
    dateCell.setNote("המייל על הפנייה הזאת לא נשלח: " + err);
  }
  return answer({ ok: true });
}

function sendLeadMail(d) {
  const to = Session.getEffectiveUser().getEmail();   // the account the script runs as: Ruth's
  if (!to) throw new Error("no address for the sheet's owner");
  MailApp.sendEmail(to, "פנייה חדשה מהאתר: " + d.name, [
    "שם: " + d.name,
    "טלפון: " + d.phone,
    "טיפול: " + d.kind,
    "",
    "כל הפניות בגיליון: " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  ].join("\n"));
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

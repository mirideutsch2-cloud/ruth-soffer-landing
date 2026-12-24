/** @OnlyCurrentDoc */
// Lives in Ruth's Google Sheet (Extensions > Apps Script), deployed as a web app.
// Every enquiry from the site's form becomes one row in the tab below, and a mail to the sheet's owner (Ruth).
// The admin panel's "לקוחות" screen reads the rows back from here and writes the status, with a key that this script makes for itself.
// The web app address and the key are private: keep them only here and in Cloudflare, never in this repo.
const TAB = "פניות";
// Columns are found by their titles, so they can be moved around in the sheet. A title that is missing is added when it is first needed.
const TITLE = { at: "תאריך ושעה", name: "שם", phone: "טלפון", kind: "טיפול", mail: "מייל", status: "סטטוס" };
const STATUSES = ["חזרתי אליה", "ליצור קשר שוב"];   // empty: not yet. Keep the same as in v8/admin/customers.js
const KEY = "PANEL_KEY";

// Run this once by hand after pasting the code: Google asks to allow sending mail, a test mail arrives,
// and the panel's key shows in the log below the code (the same key every time).
// It stays first, so it is the function that the Run button picks.
function testMail() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty(KEY)) props.setProperty(KEY, (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  console.log("המפתח לפאנל:\n" + props.getProperty(KEY));
  column(leadsTab(), TITLE.status);
  sendLeadMail({ name: "בדיקה", phone: "050-0000000", kind: "בדיקת מייל" });
}

function doPost(e) {
  let d, dateCell;
  const lock = LockService.getScriptLock();
  try {
    d = JSON.parse(e.postData.contents);
    if (d.action) {
      const mine = PropertiesService.getScriptProperties().getProperty(KEY);
      if (!mine || d.key !== mine) throw new Error("wrong key");
      if (d.action === "list") return answer(listLeads());
    }
    lock.waitLock(10000);
    if (d.action === "mark") return answer(markLead(d));
    if (d.action || !d.name || !d.phone || !d.kind) throw new Error("missing details");
    dateCell = addLead(d);
  } catch (err) {
    console.error(err);
    return answer({ ok: false, error: String(err) });
  } finally {
    SpreadsheetApp.flush();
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

// The admin panel asks where the sheet is. The address opens only for people Ruth shared it with.
function doGet() {
  return answer({ ok: true, url: SpreadsheetApp.getActiveSpreadsheet().getUrl() });
}

function addLead(d) {
  const sheet = leadsTab(), row = [];
  const put = (title, value) => { row[column(sheet, title) - 1] = value; };
  put(TITLE.at, new Date());
  put(TITLE.name, asText(d.name));
  put(TITLE.phone, asText(d.phone));
  put(TITLE.kind, asText(d.kind));
  if (d.mail) put(TITLE.mail, asText(d.mail));
  sheet.appendRow(Array.from(row, v => v === undefined ? "" : v));
  const dateCell = sheet.getRange(sheet.getLastRow(), column(sheet, TITLE.at));
  dateCell.setNumberFormat("dd/mm/yyyy hh:mm");
  return dateCell;
}

function sendLeadMail(d) {
  const to = Session.getEffectiveUser().getEmail();   // the account the script runs as: Ruth's
  if (!to) throw new Error("no address for the sheet's owner");
  MailApp.sendEmail(to, "פנייה חדשה מהאתר: " + d.name, [
    "שם: " + d.name,
    "טלפון: " + d.phone,
    ...(d.mail ? ["מייל: " + d.mail] : []),
    "טיפול: " + d.kind,
    "",
    "כל הפניות בגיליון: " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  ].join("\n"));
}

// Every enquiry, newest at the bottom of the sheet and first in the list.
function listLeads() {
  const book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(TAB);
  return { ok: true, url: book.getUrl(), leads: sheet ? readLeads(sheet).filter(l => l.name || l.phone).reverse() : [] };
}

function readLeads(sheet) {
  const [heads, ...rows] = sheet.getDataRange().getValues();
  return rows.map(r => {
    const lead = {};
    for (const k in TITLE) {
      const v = r[heads.indexOf(TITLE[k])];
      lead[k] = v instanceof Date ? v.toISOString() : String(v === undefined ? "" : v);
    }
    return lead;
  });
}

// The row is found by its date, name and phone and not by its number, so sorting or deleting rows in the sheet never marks the wrong client.
function markLead(d) {
  if (d.status !== "" && !STATUSES.includes(d.status)) throw new Error("unknown status");
  const sheet = leadsTab();
  const i = readLeads(sheet).findIndex(l => l.at === d.at && l.name === d.name && l.phone === d.phone);
  if (i < 0) throw new Error("no such enquiry");
  sheet.getRange(i + 2, column(sheet, TITLE.status)).setValue(d.status);
  return { ok: true };
}

function leadsTab() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const found = book.getSheetByName(TAB);
  if (found) return found;
  book.setSpreadsheetTimeZone("Asia/Jerusalem");
  const sheet = book.insertSheet(TAB, 0);
  sheet.setRightToLeft(true);
  sheet.setFrozenRows(1);
  [TITLE.at, TITLE.name, TITLE.phone, TITLE.kind, TITLE.status].forEach(t => column(sheet, t));
  return sheet;
}

function column(sheet, title) {
  const last = sheet.getLastColumn();
  const heads = last ? sheet.getRange(1, 1, 1, last).getValues()[0] : [];
  const i = heads.indexOf(title);
  if (i > -1) return i + 1;
  const n = last + 1;
  sheet.getRange(1, n).setValue(title).setFontWeight("bold");
  sheet.setColumnWidth(n, 170);
  if (title === TITLE.status)   // the same choices as in the panel, as a list in every cell
    sheet.getRange(2, n, sheet.getMaxRows() - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  return n;
}

// The leading apostrophe keeps a phone's first 0, and stops text like "=..." from running as a formula.
function asText(v) {
  return "'" + String(v);
}

function answer(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

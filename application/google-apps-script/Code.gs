/**
 * Receives applications from the membership form, writes them to the first
 * sheet of this spreadsheet and emails each newly saved application.
 * Each application has an ID in column A: saving the same application again
 * updates its row, a new application adds a row.
 *
 * Setup: open the Google Sheet → Extensions → Apps Script, paste this file,
 * then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
 * Copy the web app URL into SHEET_SCRIPT_URL in application/index.html.
 * After changing this file: Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
 * That keeps the same web app URL.
 * To check the setup, choose setup in the function menu and press Run (do not run doPost).
 * To check the emails, choose testEmail and press Run: it sends a sample to your own address.
 */

/* ---------- Email settings ---------- */

/** Email the person chosen under ΥΠΟΨΗ (For the attention of). */
const EMAIL_ATTENTION = true;
/** Also send the candidate a confirmation copy, to the email address typed in the form. */
const EMAIL_CANDIDATE = true;
/** Addresses that receive every application, e.g. the Provincial office. Comma-separated, or '' for none. */
const EMAIL_ALWAYS = '';
/** Name shown as the sender. Emails are sent from the Google account that owns this script. */
const SENDER_NAME = 'Pilgrim Preceptors – Greece';

/* ------------------------------------ */

/** Safe to Run from the editor: asks for permission and checks the sheet has its header row. */
function setup() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0].filter(String);
  Logger.log('Sheet "%s" is ready with %s columns (first: %s).', sheet.getName(), headers.length, headers[0]);
  Logger.log('Emails left today: %s', MailApp.getRemainingDailyQuota());
}

/** Safe to Run from the editor: sends a sample application email to your own address only. */
function testEmail() {
  const me = Session.getEffectiveUser().getEmail();
  const row = {
    'ID': 'TEST', 'CONCLAVE NAME': 'Test Conclave', 'CONCLAVE NUMBER': '1', 'APPLICATION TYPE': 'Test',
    'SURNAME': 'Papadopoulos', 'FORENAMES': 'Georgios', 'EMAIL ADDRESS': me, 'ΥΠΟΨΗ': 'Test <' + me + '>',
    'SAVED AT': new Date().toISOString()
  };
  sendApplicationEmail(row, {}, { to: [me], candidate: '' });
  Logger.log('Sample email sent to %s', me);
}

/** Opening the web app URL in a browser shows this, to confirm the deployment works. */
function doGet() {
  return ContentService.createTextOutput('Pilgrim Preceptors sheet connection is working.');
}

function doPost(e) {
  if (!e || !e.postData) {
    // Pressing Run in the editor calls doPost with no data; run setup() instead.
    return json({ ok: false, error: 'No data received' });
  }
  const data = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const lock = LockService.getScriptLock();
  const isNew = {};
  lock.waitLock(20000);
  try {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
    (data.rows || []).forEach(row => {
      const values = headers.map(h => (row[h] == null ? '' : String(row[h])));
      let i = ids.indexOf(String(row.ID));
      if (i < 0) { ids.push(String(row.ID)); i = ids.length - 1; isNew[row.ID] = true; }
      // Keep entries as typed text (dates, phone numbers with leading zeros).
      const range = sheet.getRange(i + 2, 1, 1, headers.length);
      range.setNumberFormat('@');
      range.setValues([values]);
    });
  } finally {
    lock.releaseLock();
  }

  // Emails go only for applications saved with "Save application" (notify),
  // never for "Send all to Google Sheet", so re-sending does not repeat emails.
  const sent = [], failed = [];
  (data.notify || []).forEach(n => {
    const row = (data.rows || []).find(r => String(r.ID) === String(n.id));
    if (!row) return;
    try {
      sendApplicationEmail(row, n.signatures || {}, { updated: !isNew[row.ID] });
      sent.push(row.ID);
    } catch (err) {
      console.error('Email for ' + row.ID + ' failed: ' + err);
      failed.push(row.ID);
    }
  });
  return json({ ok: true, emailed: sent, emailFailed: failed });
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Email building ---------- */

const EMAIL_RE = /[^\s<>,;"]+@[^\s<>,;"]+\.[^\s<>,;"]+/;

/** Pulls the address out of "Name <name@example.com>" or a bare address. */
function addressOf(text) {
  const m = String(text || '').match(EMAIL_RE);
  return m ? m[0] : '';
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Groups of [Greek/English label, sheet column] shown in the email and the PDF. */
const SECTIONS = [
  ['Αίτηση · Application', [
    ['Κονκλάβιο · Conclave', r => join(r['CONCLAVE NAME'], r['CONCLAVE NUMBER'] && 'No. ' + r['CONCLAVE NUMBER'])],
    ['Τύπος αίτησης · Application type', 'APPLICATION TYPE'],
    ['ΥΠΟΨΗ · For the attention of', 'ΥΠΟΨΗ'],
    ['Ημερομηνία αίτησης · Application date', 'APPLICATION DATE']
  ]],
  ['Στοιχεία υποψηφίου · Candidate', [
    ['Επώνυμο · Surname', 'SURNAME'],
    ['Όνομα · Forenames', 'FORENAMES'],
    ['Διεύθυνση · Address', r => join(r['ADDRESS str (i)'], r['ADDRESS area (ii)'], r['ADDRESS city (iii)'], r['POST CODE'], r['ADDRESS country (iv)'])],
    ['Ημ. γέννησης · Date of birth', 'DATE OF BIRTH'],
    ['Τηλέφωνο · Telephone', 'TELEPHONE NUMBER'],
    ['Κινητό · Mobile', 'MOBILE'],
    ['Email', 'EMAIL ADDRESS'],
    ['Πολιτική Προστασίας Δεδομένων · Data Protection Policy received', 'DATA PROTECTION POLICY RECEIVED']
  ]],
  ['Στοές και Περιστύλια · Lodges and Chapters', [
    ['Στοά · Craft Lodge', r => lodge(r, 'CRAFT LODGE')],
    ['Στοά 2 · Craft Lodge 2', r => lodge(r, 'CRAFT LODGE 2')],
    ['Περιστύλιο Β.Α. · Royal Arch Chapter', r => lodge(r, 'ROYAL ARCH CHAPTER')],
    ['Περιστύλιο Β.Α. 2 · Royal Arch Chapter 2', r => lodge(r, 'ROYAL ARCH CHAPTER 2')]
  ]],
  ['Υπογράφηκε · Signed', [
    ['Υποψήφιος · Candidate', 'CANDIDATE SIGNED'],
    ['Προτείνων · Proposer', 'PROPOSER SIGNED'],
    ['Υποστηρίζων · Seconder', 'SECONDER SIGNED']
  ]]
];

const SIGNATURES = [
  ['sigCandidate', 'Υπογραφή υποψηφίου · Candidate'],
  ['sigProposer', 'Υπογραφή προτείνοντος · Proposer'],
  ['sigSeconder', 'Υπογραφή υποστηρίζοντος · Seconder']
];

function join() {
  return Array.prototype.slice.call(arguments).filter(v => v && String(v).trim()).join(', ');
}

function lodge(r, key) {
  return join(r[key + ' NAME'], r[key + ' No'] && 'No. ' + r[key + ' No'], r[key + ' YEAR'] && 'Year ' + r[key + ' YEAR']);
}

/** Turns a PNG data URL from the form into an image blob, or null. */
function signatureBlob(dataUrl, name) {
  const m = String(dataUrl || '').match(/^data:image\/png;base64,(.+)$/);
  return m ? Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/png', name + '.png') : null;
}

/** HTML of the application. imgSrc(id) gives the src of each signature image. */
function applicationHtml(row, imgSrc, updated) {
  let html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1a1a1a;max-width:680px">' +
    '<h2 style="color:#0a3fbf;margin:0 0 4px">' + (updated ? 'Ενημερωμένη αίτηση μέλους · Updated membership application' : 'Νέα αίτηση μέλους · New membership application') + '</h2>' +
    '<p style="margin:0 0 16px;color:#555">Masonic Order of Pilgrim Preceptors – Greece</p>';
  SECTIONS.forEach(([title, fields]) => {
    const rows = fields.map(([label, f]) => [label, typeof f === 'function' ? f(row) : row[f]]).filter(([, v]) => v && String(v).trim());
    if (!rows.length) return;
    html += '<h3 style="margin:18px 0 6px;border-bottom:2px solid #0a3fbf;padding-bottom:4px">' + esc(title) + '</h3><table style="border-collapse:collapse;width:100%">';
    rows.forEach(([label, v]) => {
      html += '<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top;width:42%">' + esc(label) + '</td><td style="padding:4px 0;font-weight:bold">' + esc(v) + '</td></tr>';
    });
    html += '</table>';
  });
  const imgs = SIGNATURES.map(([id, label]) => [label, imgSrc(id)]).filter(([, src]) => src);
  if (imgs.length) {
    html += '<h3 style="margin:18px 0 6px;border-bottom:2px solid #0a3fbf;padding-bottom:4px">Υπογραφές · Signatures</h3>';
    imgs.forEach(([label, src]) => {
      html += '<p style="margin:8px 0 2px;color:#555">' + esc(label) + '</p><img src="' + src + '" alt="' + esc(label) + '" style="max-width:320px;max-height:120px;border:1px solid #ccc">';
    });
  }
  html += '<p style="margin:20px 0 0;color:#888;font-size:12px">Αρ. αίτησης · Application ID: ' + esc(row.ID) + ' · ' + esc(row['SAVED AT']) + '</p></div>';
  return html;
}

/**
 * Emails one application: to the ΥΠΟΨΗ person and EMAIL_ALWAYS, with a PDF,
 * and a confirmation copy to the candidate.
 * opts.to / opts.candidate override the recipients (used by testEmail).
 */
function sendApplicationEmail(row, signatures, opts) {
  opts = opts || {};
  const name = join(row['SURNAME'], row['FORENAMES']) || 'Candidate';
  const conclave = join(row['CONCLAVE NAME'], row['CONCLAVE NUMBER'] && 'No. ' + row['CONCLAVE NUMBER']);
  const subject = (opts.updated ? 'Ενημέρωση αίτησης · Updated application' : 'Νέα αίτηση μέλους · New membership application') +
    ' – ' + name + (conclave ? ' (' + conclave + ')' : '');

  const blobs = {};
  SIGNATURES.forEach(([id]) => { const b = signatureBlob(signatures[id], id); if (b) blobs[id] = b; });

  // The PDF carries the signatures as embedded images; the email body shows them inline.
  const pdfHtml = applicationHtml(row, id => blobs[id] && 'data:image/png;base64,' + Utilities.base64Encode(blobs[id].getBytes()), opts.updated);
  const pdf = Utilities.newBlob('<html><head><meta charset="utf-8"></head><body>' + pdfHtml + '</body></html>', 'text/html', 'application.html')
    .getAs('application/pdf').setName('Pilgrim_Application_' + name.replace(/[^\p{L}\p{N}]+/gu, '_') + '.pdf');
  const body = applicationHtml(row, id => blobs[id] && 'cid:' + id, opts.updated);

  let to = opts.to;
  if (!to) {
    to = [];
    if (EMAIL_ATTENTION && addressOf(row['ΥΠΟΨΗ'])) to.push(addressOf(row['ΥΠΟΨΗ']));
    EMAIL_ALWAYS.split(',').map(addressOf).filter(String).forEach(a => to.push(a));
  }
  to = to.filter((a, i) => a && to.indexOf(a) === i);
  const candidate = opts.candidate !== undefined ? opts.candidate : (EMAIL_CANDIDATE ? addressOf(row['EMAIL ADDRESS']) : '');

  if (to.length) {
    MailApp.sendEmail({
      to: to.join(','),
      subject: subject,
      htmlBody: body,
      inlineImages: blobs,
      attachments: [pdf],
      replyTo: candidate || undefined,
      name: SENDER_NAME
    });
  }
  if (candidate && !opts.updated) {
    MailApp.sendEmail({
      to: candidate,
      subject: 'Λάβαμε την αίτησή σας · We received your application – Pilgrim Preceptors',
      htmlBody: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1a1a1a;max-width:680px">' +
        '<p>Αγαπητέ ' + esc(row['FORENAMES'] || name) + ',</p><p>Η αίτησή σας ελήφθη και διαβιβάστηκε στον υπεύθυνο: <b>' + esc(row['ΥΠΟΨΗ']) + '</b>.</p>' +
        '<p>Dear ' + esc(row['FORENAMES'] || name) + ',</p><p>Your application has been received and passed to: <b>' + esc(row['ΥΠΟΨΗ']) + '</b>.</p>' +
        '<p>Ένα αντίγραφο επισυνάπτεται · A copy is attached.</p></div>',
      attachments: [pdf],
      replyTo: addressOf(row['ΥΠΟΨΗ']) || undefined,
      name: SENDER_NAME
    });
  }
}

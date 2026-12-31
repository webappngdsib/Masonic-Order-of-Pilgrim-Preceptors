// ΕΚΔΟΣΗ 23 · 09/12/2026 · Site (Μητρώο + Γραμματεία): οριστική διαγραφή μέλους από την καρτέλα «Μέλη» (op 'delete', με επιβεβαίωση ονόματος)
// ΕΚΔΟΣΗ 22 · 09/12/2026 · Site «Ιδρυτικά μέλη»: από την καρτέλα του μέλους που του λείπουν στοιχεία φεύγει το ειδικό email (ή WhatsApp) με ένα πάτημα
/**
 * Region Hellas · Προσκλήσεις ιδρυτικών μελών
 * Αποστολή προσωπικών προσκλήσεων από το Gmail σας, αυτόματη καταγραφή απαντήσεων
 * και ζωντανή σελίδα αποδοχών. Όλα από το μενού «Region Hellas» του φύλλου.
 */
const VERSION = 'ΕΚΔΟΣΗ 23';   // ίδια με την πρώτη γραμμή· φαίνεται και στο τέλος του μενού «Region Hellas»
const CONFIG = {
  SHEET: 'Μέλη',
  LETTER_PDF_ID: '1PPDE7tZDb3hRKmoWZ8LqFphGBz379WAN',
  SUBJECT: 'Pilgrim Preceptors – Αποδοχή για ιδρυτικό μέλος',
  SENDER_NAME: 'Γραμματεία Region Hellas',
  SIGNATURE_NAME: 'Δημήτριος Σκιαδόπουλος',
  SIGNATURE_ROLE: 'Γραμματεία Region Hellas',
  SITE: 'https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/',
  // Το έμβλημα του Τάγματος, φιλοξενείται στο site (PNG, ώστε να φαίνεται σε όλα τα προγράμματα email).
  EMBLEM: 'https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/assets/emblem/pilgrim-preceptors-emblem.png',
  YES: 'ΝΑΙ ΘΕΛΩ ΝΑ ΕΙΜΑΙ ΣΤΑ ΙΔΡΥΤΙΚΑ ΜΕΛΗ ΤΟΥ CONCLAVE ΣΤΟ PILGRIM PRECEPTORS',
  ACCEPT_TAG: 'ΑΠΟΔΟΧΗ ΙΔΡΥΤΙΚΟΥ ΜΕΛΟΥΣ',
  LABEL_ACCEPTED: 'Region Hellas/Αποδοχές',
  LABEL_CHECK: 'Region Hellas/Για έλεγχο',
  // Καρτέλα με μόνο ονοματεπώνυμο, Conclave και ημερομηνία αποδοχής, για τη σελίδα «Ιδρυτικά μέλη» του site.
  // Δημοσιεύεται μόνο αυτή: Αρχείο → Κοινοποίηση → Δημοσίευση στον ιστό → «Δημόσια» → CSV.
  PUBLIC_SHEET: 'Δημόσια',
  // Η διεύθυνση της εφαρμογής ιστού (Ανάπτυξη → Εφαρμογή ιστού, Πρόσβαση: Οποιοσδήποτε), που καταλήγει σε /exec.
  // Αν μείνει κενό, το script τη βρίσκει μόνο του. Τη χρησιμοποιεί η φόρμα αποδοχής του site για να καταχωρεί
  // την αποδοχή κατευθείαν στο φύλλο, χωρίς να χρειάζεται ο αδελφός να στείλει email.
  WEB_APP_URL: '',
  MAX_PER_RUN: 90,   // ένας προσωπικός λογαριασμός Gmail στέλνει έως ~100 email την ημέρα
  PAUSE_MS: 1500
};

// Τα δύο στοιχεία που συμπληρώνει το μέλος στην απάντησή του.
const FIELDS = {
  // key: το κομμάτι της ετικέτας που αναζητείται στην απάντηση (πιάνει και παλιότερες διατυπώσεις).
  lodge:   { label: 'Ήμουν Σεβάσμιος στη Στοά', key: 'Σεβάσμιος στη Στοά', hint: 'όνομα και αριθμός Στοάς, έτος που διατελέσατε Σεβάσμιος', color: '#1d4ed8', bg: '#eff4ff', col: 'Στοά (Σεβάσμιος)' },
  chapter: { label: 'Διετέλεσα/ω Πρώτος Άρχων στο Περιστύλιο Βασιλικής Αψίδος', key: 'Πρώτος Άρχων στο Περιστύλιο', hint: 'όνομα και αριθμός Περιστυλίου, έτος που διατελέσατε Πρώτος Άρχων', color: '#c62828', bg: '#fff1f1', col: 'Περιστύλιο (Πρώτος Άρχων)' }
};

// Προσωπικά στοιχεία που ζητούν η πρόσκληση ΚΟΥΜΠΙ 2 και το email ΚΟΥΜΠΙ 7. Γράφονται μόνο στην καρτέλα «Μέλη», ποτέ στη «Δημόσια».
const PERSONAL = {
  dob:      { label: 'Ημερομηνία γέννησης', en: 'Date of birth', col: 'Ημερομηνία γέννησης', hint: 'ΗΗ/ΜΜ/ΕΕΕΕ' },
  street:   { label: 'Οδός και αριθμός', en: 'Street and number', col: 'Οδός και αριθμός' },
  city:     { label: 'Πόλη', en: 'City', col: 'Πόλη' },
  postcode: { label: 'Τ.Κ.', en: 'Post code', col: 'Τ.Κ.' }
};
/** ΕΚΔΟΣΗ 12: αφαιρεί κρυφούς χαρακτήρες (από αντιγραφή-επικόλληση) και κενά στις άκρες. */
function tidy_(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u205f-\u2064\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(); }
/** Κενό ή μόνο παύλες/τελείες (π.χ. «-», «--», «…») = δεν έχει συμπληρωθεί. */
function blank_(v) { return !/[0-9A-Za-z\u0370-\u03ff\u1f00-\u1fff]/.test(tidy_(v)); }
/** ΕΚΔΟΣΗ 12: ημερομηνία γέννησης σε μορφή ΗΗ/ΜΜ/ΕΕΕΕ, ή '' αν δεν είναι έγκυρη.
 *  Δέχεται Date του φύλλου και κείμενο 11/06/1951, 11.06.1951, 11-6-1951, 11 / 6 / 51. */
function normDob_(v) {
  let d, mo, y;
  if (v instanceof Date && !isNaN(v)) {
    [d, mo, y] = Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy').split('/').map(Number);
  } else {
    const m = tidy_(v).match(/^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4}|\d{2})\.?$/);
    if (!m) return '';
    d = +m[1]; mo = +m[2]; y = +m[3];
    if (m[3].length === 2) y += (y > (new Date().getFullYear() - 18) % 100 ? 1900 : 2000);
  }
  const t = new Date(y, mo - 1, d), now = new Date().getFullYear();
  if (t.getDate() !== d || t.getMonth() !== mo - 1 || y < 1920 || y > now - 18) return '';
  return ('0' + d).slice(-2) + '/' + ('0' + mo).slice(-2) + '/' + y;
}
function okDob_(v) { return !!normDob_(v); }
function okPostcode_(v) { return /^[0-9A-Za-z][0-9A-Za-z \-]{2,9}$/.test(tidy_(v)); }

const S = {
  READY: 'Έτοιμο για αποστολή', SENT: 'Στάλθηκε', ACC: 'Αποδέχτηκε', DEC: 'Αρνήθηκε',
  CHECK: 'Απάντηση για έλεγχο', FIX: 'Διόρθωση email', ERR: 'Σφάλμα αποστολής'
};
const COLS = {
  id: 'Κωδικός', name: 'Ονοματεπώνυμο', conclave: 'Conclave', email: 'Email', phone: 'Τηλέφωνο',
  status: 'Κατάσταση', sent_at: 'Ημ/νία αποστολής', reply_at: 'Ημ/νία απάντησης', notes: 'Σημειώσεις', thread_id: 'Thread'
};
const CONCLAVES = {
  dionysius: ['Dionysius the Areopagite Conclave', 'Αθήνα'],
  haven: ['Pilgrim’s Haven Conclave', 'Πειραιάς'],
  jason: ['Jason and Sosipater Conclave', 'Κέρκυρα'],
  via: ['Via Egnatia Conclave', 'Θεσσαλονίκη']
};

/* ---------- menu ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Region Hellas')
    .addItem('ΚΟΥΜΠΙ 1 Δοκιμαστικό email σε εμένα', 'sendTestToMe')
    .addItem('ΚΟΥΜΠΙ 2 Αποστολή προσκλήσεων', 'sendInvitations')
    .addItem('ΚΟΥΜΠΙ 3 Έλεγχος απαντήσεων τώρα', 'checkReplies')
    .addItem('ΚΟΥΜΠΙ 4 Σελίδα ιδρυτικών μελών (site)', 'showAcceptancePageLink')
    .addItem('ΚΟΥΜΠΙ 5 Ενημέρωση καρτέλας «Δημόσια»', 'updatePublicSheet')
    .addItem('ΚΟΥΜΠΙ 6 Αυτόματη καταχώριση απαντήσεων (κάθε 30 λεπτά)', 'startAutoCheck')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 7Α Ζήτηση στοιχείων μέλους: δοκιμαστικό σε εμένα', 'sendDetailsTestToMe')
    .addItem('ΚΟΥΜΠΙ 7Β Ζήτηση στοιχείων μέλους: αποστολή στα μέλη', 'sendDetailsRequests')
    .addItem('ΚΟΥΜΠΙ 8 Ειδοποιήσεις WhatsApp', 'showWhatsApp')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 9Α Λείπουν στοιχεία: ενημέρωση στήλης', 'updateMissingColumn')
    .addItem('ΚΟΥΜΠΙ 9Β Λείπουν στοιχεία: δοκιμαστικό email σε εμένα', 'sendMissingTestToMe')
    .addItem('ΚΟΥΜΠΙ 9Γ Λείπουν στοιχεία: email σε όλους όσους λείπουν', 'sendMissingRequests')
    .addItem('ΚΟΥΜΠΙ 9Δ Λείπουν στοιχεία: email μόνο στις επιλεγμένες γραμμές', 'sendMissingSelected')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 10Α Μητρώο: κωδικός διαχείρισης (σελίδα site)', 'setAdminKey')
    .addItem('ΚΟΥΜΠΙ 10Β Μητρώο: ιδιωτικός κατάλογος μελών', 'showDirectoryLink')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 11Α Υπενθύμιση σε όσους δεν απάντησαν: δοκιμαστικό σε εμένα', 'sendReminderTestToMe')
    .addItem('ΚΟΥΜΠΙ 11Β Υπενθύμιση σε όσους δεν απάντησαν: αποστολή', 'sendReminders')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 12Α Λίστα «ΔΕΝ ΕΧΟΥΝ ΑΠΑΝΤΗΣΕΙ» → email σε ' + REPORT_TO, 'sendNoReplyReport')
    .addItem('ΚΟΥΜΠΙ 12Β Λίστα «ΑΡΝΗΘΗΚΑΝ» → email σε ' + REPORT_TO, 'sendDeclinedReport')
    .addSeparator()
    .addItem('ΚΟΥΜΠΙ 13Α Επιβεβαίωση πλήρων στοιχείων: δοκιμαστικό σε εμένα', 'sendFullConfTestToMe')
    .addItem('ΚΟΥΜΠΙ 13Β Επιβεβαίωση πλήρων στοιχείων: αποστολή (μία φορά ανά μέλος)', 'sendFullConfirmations')
    .addSeparator()
    .addItem('Διακοπή αυτόματου ελέγχου απαντήσεων', 'removeHourlyCheck')
    .addSeparator()
    .addItem('Κώδικας: ' + VERSION, 'showVersion')
    .addToUi();
}
function showVersion() {
  SpreadsheetApp.getUi().alert('Region Hellas', 'Εγκατεστημένος κώδικας: ' + VERSION, SpreadsheetApp.getUi().ButtonSet.OK);
}

/* ---------- sheet helpers ---------- */
function rows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET);
  if (!sh) throw new Error('Δεν βρέθηκε η καρτέλα «' + CONFIG.SHEET + '».');
  const values = sh.getDataRange().getValues();
  const head = values[0].map(h => String(h).trim());
  const col = {};
  Object.keys(COLS).forEach(k => {
    const i = head.indexOf(COLS[k]);
    if (i < 0) throw new Error('Λείπει η στήλη «' + COLS[k] + '».');
    col[k] = i;
  });
  // Προαιρετικές στήλες για τα δύο στοιχεία της απάντησης: αν υπάρχουν στο φύλλο, συμπληρώνονται αυτόματα.
  Object.keys(FIELDS).forEach(k => { const i = head.indexOf(FIELDS[k].col); if (i >= 0) col[k] = i; });
  Object.keys(PERSONAL).forEach(k => { const i = head.indexOf(PERSONAL[k].col); if (i >= 0) col[k] = i; });
  { const i = head.indexOf(MISSING_COL); if (i >= 0) col.missing = i; }
  { const i = head.indexOf(CHECK_COL); if (i >= 0) col.checkLink = i; }
  { const i = head.indexOf(LASTMAIL_COL); if (i >= 0) col.lastMail = i; }
  { const i = head.indexOf(FULLCONF_COL); if (i >= 0) col.fullConf = i; }
  { const i = head.indexOf(WAMISS_COL); if (i >= 0) col.waMiss = i; }
  // Optional and read-only. A blank cell means the office is unassigned.
  { const i = head.indexOf('Αξίωμα / Office'); if (i >= 0) col.office = i; }
  const list = values.slice(1).map((v, i) => {
    const o = { _row: i + 2 };
    Object.keys(col).forEach(k => o[k] = v[col[k]]);
    o.status = String(o.status || '').trim();
    return o;
  }).filter(o => String(o.id).trim());
  return { sh, col, list };
}
function set_(sh, col, r, key, value) { sh.getRange(r._row, col[key] + 1).setValue(value); r[key] = value; }
function conclaveKey_(v) {
  const s = String(v || '').toLowerCase();
  if (CONCLAVES[s]) return s;
  return Object.keys(CONCLAVES).find(k => s.indexOf(k) >= 0 || s.indexOf(CONCLAVES[k][1].toLowerCase()) >= 0) || s;
}
function conclaveLabel_(v) { const c = CONCLAVES[conclaveKey_(v)]; return c ? c[0] + ' · ' + c[1] : String(v); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function me_() { return Session.getEffectiveUser().getEmail(); }

/* ---------- email ---------- */
function buildEmail_(r) {
  const conclave = conclaveLabel_(r.conclave);
  const name = String(r.name).trim();
  const day_ = (weekday, num, month, what) => '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 10px;"><tr>' +
    '<td width="112" align="center" valign="top" bgcolor="#470a6f" style="background:#470a6f;border-radius:8px;padding:10px 6px;color:#f2c94c;font-family:Georgia,serif;">' +
    '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#e5d6ec;">' + weekday + '</div>' +
    '<div style="font-size:30px;font-weight:bold;line-height:1.1;">' + num + '</div>' +
    '<div style="font-size:12px;color:#f0d98f;">' + month + '</div></td>' +
    '<td valign="middle" style="padding:6px 0 6px 16px;font-size:14px;line-height:1.6;border-bottom:1px solid #eee8f0;">' + what + '</td></tr></table>';
  const field = f => '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px;"><tr>' +
    '<td bgcolor="' + f.bg + '" style="background:' + f.bg + ';border:3px solid ' + f.color + ';border-radius:10px;padding:14px 16px;">' +
    '<span style="display:inline-block;background:' + f.color + ';color:#ffffff;font-size:10px;font-weight:bold;letter-spacing:1px;border-radius:20px;padding:3px 9px;margin-bottom:7px;">ΥΠΟΧΡΕΩΤΙΚΟ</span>' +
    '<div style="font-size:16px;font-weight:800;line-height:1.35;color:' + f.color + ';">' + f.label + ':</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:8px;"><tr>' +
    '<td width="68%" style="border-bottom:1px dashed ' + f.color + ';height:22px;"></td><td width="4%"></td>' +
    '<td width="28%" style="border-bottom:1px dashed ' + f.color + ';height:22px;"></td></tr><tr>' +
    '<td style="font-size:12px;color:#5e5265;padding-top:5px;">Όνομα και αριθμός</td><td></td>' +
    '<td style="font-size:12px;color:#5e5265;padding-top:5px;">Έτος</td></tr></table></td></tr></table>';
  // Το πράσινο κουμπί ανοίγει τη φόρμα αποδοχής του site: δεν προχωρά αν λείπει Στοά ή Περιστύλιο (pop-up),
  // και μετά στέλνει την αποδοχή κατευθείαν στο doPost παρακάτω (χωρίς email από το μέλος).
  // t: υπογραφή του κωδικού, ώστε κανείς να μην μπορεί να καταχωρίσει αποδοχή για άλλον.
  const form = formUrl_(r);
  const row = (k, v) => '<tr><td style="padding:6px 14px 6px 0;color:#5e5265;font-size:14px;white-space:nowrap;">' + k +
    '</td><td style="padding:6px 0;font-size:14px;font-weight:bold;">' + esc_(v || '—') + '</td></tr>';
  const html =
'<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
'<body style="margin:0;padding:0;background:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#292333;">' +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0f5;"><tr><td align="center" style="padding:24px 12px;">' +
'<table role="presentation" width="640" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:640px;background:#ffffff;border:1px solid #e6dfeb;border-radius:8px;overflow:hidden;">' +
'<tr><td bgcolor="#470a6f" style="background:#470a6f;padding:26px 34px 24px;text-align:center;border-bottom:5px solid #c9a34a;">' +
'<img src="' + CONFIG.EMBLEM + '" width="138" height="116" alt="Έμβλημα του The Masonic Order of Pilgrim Preceptors" style="display:block;margin:0 auto 14px;border:0;outline:none;width:138px;height:116px;">' +
'<div style="font-size:12px;letter-spacing:2px;color:#e5d6ec;text-transform:uppercase;">The Masonic Order of Pilgrim Preceptors</div>' +
'<div style="font-family:Georgia,serif;font-size:29px;font-weight:bold;color:#ffffff;margin-top:8px;">REGION HELLAS</div>' +
'<div style="font-size:13px;letter-spacing:1px;color:#f0d98f;margin-top:9px;">FOUR CONCLAVES · CONSTITUTION OF A NEW REGION</div>' +
'</td></tr><tr><td style="padding:28px 34px 8px;">' +
'<p style="margin:0 0 14px;font-size:16px;">Αγαπητέ Αδελφέ <strong>' + esc_(name) + '</strong>,</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">Ο Αδελφός <strong>Ιωάννης Μπενετάτος</strong>, Past Grand Registrar του The Masonic Order of Pilgrim Preceptors και Provincial Grand Master της Province of Greece του Masonic Order of Athelstan, μαζί με τον Αδελφό <strong>Αριστείδη Σάμιο</strong>, Past Grand Registrar και Designated Regional Governor, έχουν την τιμή να σας απευθύνουν <strong>προσωπική πρόσκληση</strong> για να γίνετε <strong>Ιδρυτικό Μέλος</strong> ενός από τα τέσσερα νέα Conclaves που πρόκειται να εγκαθιδρυθούν στην Ελλάδα.</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">Η πρόσκληση είναι προσωπική. Η επιλογή προς το πρόσωπό σας εκφράζει την εκτίμηση για την αδελφική σας προσφορά και τη συμβολή σας στην Ελευθεροτεκτονική.</p>' +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#f7f3f8;border-left:4px solid #c9a34a;"><tr><td style="padding:14px 18px;">' +
'<div style="font-family:Georgia,serif;font-size:16px;color:#48145f;font-weight:bold;margin-bottom:6px;">Προϋπόθεση εισδοχής</div>' +
'<div style="font-size:14px;line-height:1.6;">Ο υποψήφιος πρέπει να είναι εγκατεστημένος Σεβάσμιος Διδάσκαλος σε Στοά υπό την Εθνική Μεγάλη Στοά της Ελλάδος και Α΄ Άρχων σε Περιστύλιο Βασιλικής Αψίδος υπό το Ύπατο Μέγα Περιστύλιο της Ελλάδος, διατηρώντας ενεργή ιδιότητα μέλους στα αντίστοιχα σώματα.</div>' +
'</td></tr></table>' +
'<div style="font-family:Georgia,serif;font-size:18px;color:#48145f;font-weight:bold;margin:24px 0 10px;text-align:center;">Εορταστικό διήμερο · Αθήνα</div>' +
day_('Παρασκευή', '26', 'Φεβρουαρίου 2027', 'Εγκαθίδρυση των τεσσάρων νέων Conclaves και επίσημο Constitution του Region Hellas. Ο Αδελφός Αριστείδης Σάμιος αναλαμβάνει καθήκοντα Regional Governor.') +
day_('Σάββατο', '27', 'Φεβρουαρίου 2027', 'Επαρχιακή Μεγάλη Συνέλευση της Επαρχίας Ελλάδος του Masonic Order of Athelstan, με Αφιέρωση του νέου Επαρχιακού Λαβάρου και Εγκαθίδρυση του όγδοου Court της Επαρχίας.') +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 14px;"><tr><td style="padding:12px 16px;border:1px solid #e6dfeb;border-radius:8px;font-size:14px;line-height:1.6;">' +
'<p style="margin:0 0 8px;"><strong style="color:#48145f;">Φιλοξενία:</strong> Δωρεάν διαμονή για αδελφούς εκτός της διοργανώτριας περιοχής, τις νύχτες 25 και 26 Φεβρουαρίου, καθώς και γεύμα το Σάββατο 27 Φεβρουαρίου.</p>' +
'<p style="margin:0;"><strong style="color:#48145f;">Ετήσια συνδρομή και διάσημα:</strong> €100 συνολικά, συμπεριλαμβανομένων regalia και των απαιτούμενων τυπικών.</p>' +
'</td></tr></table>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">Παρακαλούμε επιβεβαιώστε τη συμμετοχή σας <strong>εντός τριών (3) ημερών</strong> από την παραλαβή της πρόσκλησης. Το αναλυτικό πρόγραμμα και οι λοιπές λεπτομέρειες θα γνωστοποιηθούν εγκαίρως. Η επίσημη επιστολή επισυνάπτεται σε PDF.</p>' +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#f7f3f8;border-left:4px solid #c9a34a;"><tr><td style="padding:14px 18px;">' +
'<div style="font-family:Georgia,serif;font-size:16px;color:#48145f;font-weight:bold;margin-bottom:6px;">Τα στοιχεία σας</div>' +
'<table role="presentation" cellspacing="0" cellpadding="0" border="0">' + row('Όνομα', name) + row('Conclave', conclave) + row('Email', r.email) + row('Τηλέφωνο', r.phone) + '</table>' +
'<div style="font-size:12px;color:#5e5265;margin-top:6px;">Αν κάποιο στοιχείο χρειάζεται διόρθωση, γράψτε το στην απάντησή σας.</div>' +
'</td></tr></table>' +
'<div style="font-family:Georgia,serif;font-size:16px;color:#48145f;font-weight:bold;margin:22px 0 4px;">Στοιχεία που θα σας ζητηθούν</div>' +
'<p style="margin:0 0 12px;font-size:13px;color:#5e5265;line-height:1.5;">Τα παρακάτω στοιχεία είναι <strong>υποχρεωτικά</strong>. Πατώντας το πράσινο κουμπί ανοίγει η φόρμα αποδοχής με τα ίδια πεδία· η αποδοχή καταχωρείται μόλις τα συμπληρώσετε.</p>' +
field(FIELDS.lodge) + field(FIELDS.chapter) + personalBox_() +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 6px;"><tr><td align="center">' +
'<a href="' + esc_(form) + '" target="_blank" style="display:inline-block;background:#1f7a3a;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;line-height:1.4;padding:15px 22px;border-radius:6px;">✔ ΝΑΙ, ΘΕΛΩ ΝΑ ΕΙΜΑΙ ΙΔΡΥΤΙΚΟ ΜΕΛΟΣ</a>' +
'</td></tr><tr><td align="center" style="padding-top:10px;font-size:13px;color:#5e5265;line-height:1.5;">Πατήστε το κουμπί, συμπληρώστε Στοά, Περιστύλιο και τα προσωπικά σας στοιχεία, και πατήστε «Αποστολή αποδοχής».<br>Η αποδοχή σας καταχωρείται αμέσως και λαμβάνετε επιβεβαίωση με email.</td></tr></table>' +
'<p style="margin:22px 0 4px;font-size:15px;line-height:1.65;">Περισσότερες γενικές πληροφορίες για το Τάγμα, την Περιφέρεια Ελλάδος και το πρόγραμμα των εκδηλώσεων θα βρείτε στον ειδικό ενημερωτικό ιστότοπο του Region Hellas:</p>' +
'<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:16px auto 22px;"><tr>' +
'<td align="center" bgcolor="#470a6f" style="background:#470a6f;border:2px solid #d4af37;border-radius:10px;">' +
'<a href="' + CONFIG.SITE + '" target="_blank" style="display:inline-block;padding:18px 56px;font-family:Georgia,\'Times New Roman\',serif;font-size:22px;font-weight:bold;letter-spacing:2px;color:#f2c94c;text-decoration:none;">ΠΛΗΡΟΦΟΡΙΕΣ</a>' +
'</td></tr></table>' +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 18px;"><tr><td style="border-top:2px solid #c9a34a;font-size:0;line-height:0;">&nbsp;</td></tr></table>' +
'<div lang="en">' +
'<div style="font-size:12px;letter-spacing:2px;color:#897e8d;text-align:center;margin:0 0 14px;">ENGLISH</div>' +
'<p style="margin:0 0 14px;font-size:16px;">Dear Brother,</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">Bro. <strong>Ioannis Benetatos</strong>, Past Grand Registrar of The Masonic Order of Pilgrim Preceptors and Provincial Grand Master of the Province of Greece of the Masonic Order of Athelstan, together with Bro. <strong>Aristidis Samios</strong>, Past Grand Registrar and Designated Regional Governor, have the honour to extend to you a <strong>personal invitation</strong> to become a <strong>Founding Member</strong> of one of the four new Conclaves to be established in Greece.</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">This invitation is personal. The choice of you in particular reflects our esteem for your fraternal service and your contribution to Freemasonry.</p>' +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#f7f3f8;border-left:4px solid #c9a34a;"><tr><td style="padding:14px 18px;">' +
'<div style="font-family:Georgia,serif;font-size:16px;color:#48145f;font-weight:bold;margin-bottom:6px;">Requirement for admission</div>' +
'<div style="font-size:14px;line-height:1.6;">Candidates must be an installed Worshipful Master of a Lodge under the National Grand Lodge of Greece and a First Principal of a Royal Arch Chapter under the Supreme Grand Royal Arch Chapter of Greece, maintaining active membership of both.</div>' +
'</td></tr></table>' +
'<div style="font-family:Georgia,serif;font-size:18px;color:#48145f;font-weight:bold;margin:24px 0 10px;text-align:center;">Festive weekend · Athens</div>' +
day_('Friday', '26', 'February 2027', 'Consecration of the four new Conclaves and official Constitution of Region Hellas. Bro. Aristidis Samios assumes office as Regional Governor.') +
day_('Saturday', '27', 'February 2027', 'Provincial Grand Court of the Province of Greece of the Masonic Order of Athelstan, with the Dedication of the new Provincial Banner and the Consecration of the eighth Court of the Province.') +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 14px;"><tr><td style="padding:12px 16px;border:1px solid #e6dfeb;border-radius:8px;font-size:14px;line-height:1.6;">' +
'<p style="margin:0 0 8px;"><strong style="color:#48145f;">Hospitality:</strong> Free accommodation for Brethren from outside the host area on the nights of 25 and 26 February, and a meal on Saturday 27 February.</p>' +
'<p style="margin:0;"><strong style="color:#48145f;">Annual subscription and regalia:</strong> €100 in total, including regalia and the required rituals.</p>' +
'</td></tr></table>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">Kindly confirm your participation <strong>within three (3) days</strong> of receiving this invitation. The detailed programme and further information will be announced in due course. The official letter is attached as a PDF.</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">In your reply, please state the name, number and year of the <strong style="color:#1d4ed8;">Lodge of which you were Worshipful Master</strong> (blue box) and of the <strong style="color:#c62828;">Royal Arch Chapter of which you served / serve as First Principal</strong> (red box), as well as your <strong style="color:#470a6f;">date of birth (DD/MM/YYYY) and address: street and number, city, post code</strong> (purple box). All are required: the green button above opens a short acceptance form; once they are filled in, your acceptance is recorded at once and you receive a confirmation by email.</p>' +
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">More about the Order, Region Hellas and the programme of events on the Region Hellas website: press <strong>ΠΛΗΡΟΦΟΡΙΕΣ</strong> above, or visit <a href="' + CONFIG.SITE + '" style="color:#48145f;font-weight:bold;">' + CONFIG.SITE + '</a></p>' +
'</div>' +
'<p style="margin:20px 0 4px;font-size:14px;">Με αδελφικούς χαιρετισμούς · With warm fraternal regards,</p>' +
'<p style="margin:0 0 3px;font-size:15px;font-weight:bold;">' + esc_(CONFIG.SIGNATURE_NAME) + '</p>' +
'<p style="margin:0 0 18px;font-size:13px;color:#5e5265;">' + esc_(CONFIG.SIGNATURE_ROLE) + '</p>' +
'</td></tr><tr><td style="padding:18px 34px 22px;text-align:center;border-top:1px solid #eee8f0;color:#897e8d;font-size:11px;">THE MASONIC ORDER OF PILGRIM PRECEPTORS · REGION HELLAS</td></tr>' +
'</table></td></tr></table></body></html>';
  const text =
'Αγαπητέ Αδελφέ ' + name + ',\n\n' +
'Ο Αδελφός Ιωάννης Μπενετάτος, Past Grand Registrar του The Masonic Order of Pilgrim Preceptors και Provincial Grand Master της Province of Greece του Masonic Order of Athelstan, μαζί με τον Αδελφό Αριστείδη Σάμιο, Past Grand Registrar και Designated Regional Governor, έχουν την τιμή να σας απευθύνουν προσωπική πρόσκληση για να γίνετε Ιδρυτικό Μέλος ενός από τα τέσσερα νέα Conclaves που πρόκειται να εγκαθιδρυθούν στην Ελλάδα.\n\n' +
'Η πρόσκληση είναι προσωπική. Η επιλογή προς το πρόσωπό σας εκφράζει την εκτίμηση για την αδελφική σας προσφορά και τη συμβολή σας στην Ελευθεροτεκτονική.\n\n' +
'ΠΡΟΫΠΟΘΕΣΗ ΕΙΣΔΟΧΗΣ\nΟ υποψήφιος πρέπει να είναι εγκατεστημένος Σεβάσμιος Διδάσκαλος σε Στοά υπό την Εθνική Μεγάλη Στοά της Ελλάδος και Α΄ Άρχων σε Περιστύλιο Βασιλικής Αψίδος υπό το Ύπατο Μέγα Περιστύλιο της Ελλάδος, διατηρώντας ενεργή ιδιότητα μέλους στα αντίστοιχα σώματα.\n\n' +
'ΕΟΡΤΑΣΤΙΚΟ ΔΙΗΜΕΡΟ · ΑΘΗΝΑ\n' +
'Παρασκευή 26 Φεβρουαρίου 2027: Εγκαθίδρυση των τεσσάρων νέων Conclaves και επίσημο Constitution του Region Hellas. Ο Αδελφός Αριστείδης Σάμιος αναλαμβάνει καθήκοντα Regional Governor.\n' +
'Σάββατο 27 Φεβρουαρίου 2027: Επαρχιακή Μεγάλη Συνέλευση της Επαρχίας Ελλάδος του Masonic Order of Athelstan, με Αφιέρωση του νέου Επαρχιακού Λαβάρου και Εγκαθίδρυση του όγδοου Court της Επαρχίας.\n\n' +
'Φιλοξενία: Δωρεάν διαμονή για αδελφούς εκτός της διοργανώτριας περιοχής, τις νύχτες 25 και 26 Φεβρουαρίου, καθώς και γεύμα το Σάββατο 27 Φεβρουαρίου.\n' +
'Ετήσια συνδρομή και διάσημα: €100 συνολικά, συμπεριλαμβανομένων regalia και των απαιτούμενων τυπικών.\n\n' +
'Παρακαλούμε επιβεβαιώστε τη συμμετοχή σας εντός τριών (3) ημερών από την παραλαβή της πρόσκλησης. Το αναλυτικό πρόγραμμα και οι λοιπές λεπτομέρειες θα γνωστοποιηθούν εγκαίρως. Η επίσημη επιστολή επισυνάπτεται σε PDF.\n\n' +
'Τα στοιχεία σας:\nΌνομα: ' + name + '\nConclave: ' + conclave + '\nEmail: ' + (r.email || '—') + '\nΤηλέφωνο: ' + (r.phone || '—') + '\n\n' +
'ΣΤΟΙΧΕΙΑ ΠΟΥ ΘΑ ΣΑΣ ΖΗΤΗΘΟΥΝ (υποχρεωτικά):\n- ' + FIELDS.lodge.label + ': όνομα και αριθμός, έτος\n- ' + FIELDS.chapter.label + ': όνομα και αριθμός, έτος\n- Ημερομηνία γέννησης (ΗΗ/ΜΜ/ΕΕΕΕ)\n- Οδός και αριθμός, Πόλη, Τ.Κ.\n\n' +
'ΦΟΡΜΑ ΑΠΟΔΟΧΗΣ (η αποδοχή καταχωρείται αμέσως):\n' + form + '\n\n' +
'Περισσότερες γενικές πληροφορίες για το Τάγμα, την Περιφέρεια Ελλάδος και το πρόγραμμα των εκδηλώσεων θα βρείτε στον ειδικό ενημερωτικό ιστότοπο του Region Hellas.\n' +
'ΠΛΗΡΟΦΟΡΙΕΣ: ' + CONFIG.SITE + '\n\n' +
'———— ENGLISH ————\n\n' +
'Dear Brother,\n\n' +
'Bro. Ioannis Benetatos, Past Grand Registrar of The Masonic Order of Pilgrim Preceptors and Provincial Grand Master of the Province of Greece of the Masonic Order of Athelstan, together with Bro. Aristidis Samios, Past Grand Registrar and Designated Regional Governor, have the honour to extend to you a personal invitation to become a Founding Member of one of the four new Conclaves to be established in Greece.\n\n' +
'This invitation is personal. The choice of you in particular reflects our esteem for your fraternal service and your contribution to Freemasonry.\n\n' +
'REQUIREMENT FOR ADMISSION\nCandidates must be an installed Worshipful Master of a Lodge under the National Grand Lodge of Greece and a First Principal of a Royal Arch Chapter under the Supreme Grand Royal Arch Chapter of Greece, maintaining active membership of both.\n\n' +
'FESTIVE WEEKEND · ATHENS\n' +
'Friday 26 February 2027: Consecration of the four new Conclaves and official Constitution of Region Hellas. Bro. Aristidis Samios assumes office as Regional Governor.\n' +
'Saturday 27 February 2027: Provincial Grand Court of the Province of Greece of the Masonic Order of Athelstan, with the Dedication of the new Provincial Banner and the Consecration of the eighth Court of the Province.\n\n' +
'Hospitality: Free accommodation for Brethren from outside the host area on the nights of 25 and 26 February, and a meal on Saturday 27 February.\n' +
'Annual subscription and regalia: €100 in total, including regalia and the required rituals.\n\n' +
'Kindly confirm your participation within three (3) days of receiving this invitation. The detailed programme and further information will be announced in due course. The official letter is attached as a PDF.\n\n' +
'In your reply, please state the name, number and year of the Lodge of which you were Worshipful Master and of the Royal Arch Chapter of which you served / serve as First Principal, as well as your date of birth (DD/MM/YYYY) and address: street and number, city, post code (all required).\n\n' +
'More information: ' + CONFIG.SITE + '\n\n' +
'Με αδελφικούς χαιρετισμούς · With warm fraternal regards,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE + '\n';
  return { html, text };
}
/** Προσωπικός σύνδεσμος προς τη φόρμα του site (m=1: το μέλος έχει ήδη αποδεχτεί και συμπληρώνει μόνο τα στοιχεία). */
function formUrl_(r, m) {
  const api = webAppUrl_();
  return CONFIG.SITE + 'reply.html?n=' + encodeURIComponent(String(r.name).trim()) + '&c=' + encodeURIComponent(conclaveLabel_(r.conclave)) +
    '&id=' + encodeURIComponent(r.id) + '&t=' + token_(r.id) + (api ? '&u=' + encodeURIComponent(api) : '') + (r._test ? '&x=1' : '') +
    (m === 2 ? '&m=2&need=' + (r._need || missing_(r)).join(',') : m ? '&m=1' : '') + '&to=' + encodeURIComponent(me_());
}
/** Μωβ πλαίσιο «Προσωπικά στοιχεία» για τα email (πρόσκληση ΚΟΥΜΠΙ 2 και ΚΟΥΜΠΙ 7). */
function personalBox_() {
  return '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px;"><tr>' +
    '<td bgcolor="#f7f3f8" style="background:#f7f3f8;border:3px solid #470a6f;border-radius:10px;padding:14px 16px;">' +
    '<span style="display:inline-block;background:#470a6f;color:#ffffff;font-size:10px;font-weight:bold;letter-spacing:1px;border-radius:20px;padding:3px 9px;margin-bottom:7px;">ΥΠΟΧΡΕΩΤΙΚΟ</span>' +
    '<div style="font-size:16px;font-weight:800;line-height:1.35;color:#470a6f;">Προσωπικά στοιχεία:</div>' +
    '<div style="font-size:14px;line-height:1.7;margin-top:4px;">Ημερομηνία γέννησης <span style="color:#5e5265;">(ΗΗ/ΜΜ/ΕΕΕΕ)</span><br>Οδός και αριθμός · Πόλη · Τ.Κ.</div>' +
    '<div style="font-size:12px;color:#5e5265;margin-top:3px;">Date of birth (DD/MM/YYYY) · Street and number · City · Post code</div></td></tr></table>';
}
function letter_() { return DriveApp.getFileById(CONFIG.LETTER_PDF_ID).getBlob(); }
function send_(to, r, pdf) {
  const m = buildEmail_(r);
  return GmailApp.createDraft(to, CONFIG.SUBJECT, m.text, { htmlBody: m.html, attachments: [pdf], name: CONFIG.SENDER_NAME }).send();
}

/* ΚΟΥΜΠΙ 1 test */
/** Χωρίς εφαρμογή ιστού η φόρμα δεν μπορεί να καταχωρεί αποδοχές, οπότε δεν στέλνουμε. */
function needWebApp_() {
  if (webAppUrl_()) return false;
  SpreadsheetApp.getUi().alert('Πρώτα η εφαρμογή ιστού',
    'Η φόρμα αποδοχής καταχωρεί τις απαντήσεις μέσω της εφαρμογής ιστού του script.\n\n' +
    'Apps Script → Ανάπτυξη (Deploy) → Νέα ανάπτυξη → ⚙ Εφαρμογή ιστού (Web app)\n' +
    'Εκτέλεση ως: Εγώ · Ποιος έχει πρόσβαση: Οποιοσδήποτε (Anyone) → Ανάπτυξη → Εξουσιοδότηση.\n\nΜετά ξαναπατήστε το μενού.',
    SpreadsheetApp.getUi().ButtonSet.OK);
  return true;
}
function sendTestToMe() {
  if (needWebApp_()) return;
  ensureHourlyCheck_();
  const r = Object.assign({}, rows_().list.find(x => x.email), { _test: true });
  send_(me_(), r, letter_());
  SpreadsheetApp.getUi().alert('Δοκιμαστικό email',
    'Στάλθηκε στο ' + me_() + ' με τα στοιχεία του ' + r.name + '.\n\nΑνοίξτε το στο Gmail και πατήστε το πράσινο κουμπί για να δείτε τη φόρμα αποδοχής.\nΕίναι δοκιμή: η απάντηση γράφεται στην καρτέλα «Δοκιμές» (όχι στη γραμμή του μέλους) και η επιβεβαίωση έρχεται σε εσάς.\nΤα μέλη ΔΕΝ έλαβαν τίποτα.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/* ΚΟΥΜΠΙ 2 send */
function sendInvitations() {
  const ui = SpreadsheetApp.getUi();
  if (needWebApp_()) return;
  const { sh, col, list } = rows_();
  const pending = list.filter(r => r.email && !r.sent_at && r.status === S.READY);
  if (!pending.length) { ui.alert('Δεν υπάρχουν μέλη με κατάσταση «' + S.READY + '».'); return; }
  const quota = MailApp.getRemainingDailyQuota();
  const n = Math.min(pending.length, CONFIG.MAX_PER_RUN, Math.max(0, quota - 2));
  if (n === 0) { ui.alert('Το σημερινό όριο αποστολών του Gmail εξαντλήθηκε. Δοκιμάστε ξανά αύριο.'); return; }
  const ok = ui.alert('Αποστολή προσκλήσεων',
    'Θα σταλούν τώρα ' + n + ' προσκλήσεις' + (pending.length > n ? ' (από ' + pending.length + '· οι υπόλοιπες αύριο, λόγω ορίου του Gmail)' : '') + '.\n\nΣυνέχεια;',
    ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const pdf = letter_();
  let sent = 0, failed = 0;
  for (const r of pending.slice(0, n)) {
    try {
      const msg = send_(String(r.email).trim(), r, pdf);
      set_(sh, col, r, 'sent_at', new Date());
      set_(sh, col, r, 'thread_id', msg.getThread().getId());
      set_(sh, col, r, 'status', S.SENT);
      sent++;
    } catch (e) {
      set_(sh, col, r, 'status', S.ERR);
      set_(sh, col, r, 'notes', String(e.message || e));
      failed++;
    }
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG.PAUSE_MS);
  }
  ensureHourlyCheck_();
  const left = pending.length - sent - failed;
  ui.alert('Ολοκληρώθηκε',
    'Στάλθηκαν ' + sent + ' προσκλήσεις.' + (failed ? '\nΑπέτυχαν ' + failed + ' (δείτε τη στήλη Σημειώσεις).' : '') +
    (left ? '\n\nΑπομένουν ' + left + '. Πατήστε ξανά «ΚΟΥΜΠΙ 2 Αποστολή προσκλήσεων» αύριο.' : '') +
    '\n\nΟι απαντήσεις καταγράφονται αυτόματα (φόρμα: αμέσως · email: κάθε 30 λεπτά).', ui.ButtonSet.OK);
}

/* ΚΟΥΜΠΙ 11 υπενθύμιση (ΕΚΔΟΣΗ 13): η ίδια προσωπική πρόσκληση με τη φόρμα αποδοχής (Στοά, Περιστύλιο,
 * ημερομηνία γέννησης, διεύθυνση), σε όσους έχουν κατάσταση «Στάλθηκε» (δεν απάντησαν ακόμη). */
const REMIND_NOTE = 'Υπενθύμιση';
const REMIND_SUBJECT = 'Υπενθύμιση · ' + CONFIG.SUBJECT;
/** Όλα τα νήματα Gmail ενός μέλους (πρόσκληση + υπενθυμίσεις), χωρισμένα με κόμμα στη στήλη «Thread». */
function threads_(r) { return String(r.thread_id || '').split(/[,\s]+/).map(x => x.trim()).filter(Boolean); }
function needRemind_(list) {
  const today = REMIND_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  return list.filter(r => r.status === S.SENT && String(r.email || '').trim() && String(r.notes || '').indexOf(today) < 0);
}
function sendRemind_(to, r, pdf) {
  const m = buildEmail_(r), name = String(r.name).trim();
  const lead = 'Αγαπητέ Αδελφέ ' + name + ', σας υπενθυμίζουμε με αγάπη την παρακάτω πρόσκληση. Αν δεν έχετε απαντήσει ακόμη, πατήστε το πράσινο κουμπί: ' +
    'στη φόρμα δηλώνετε την απάντησή σας και, αν αποδέχεστε, συμπληρώνετε μαζί και όλα τα στοιχεία (Στοά, Περιστύλιο, ημερομηνία γέννησης, διεύθυνση).';
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto 12px;padding:14px 18px;background:#fff8e1;border:2px solid #c9a34a;border-radius:8px;color:#292333;font-size:15px;line-height:1.55;">' +
    '<strong>🔔 Υπενθύμιση</strong><br>' + esc_(lead) + '</div>' + m.html;
  return GmailApp.createDraft(to, (r._test ? 'ΔΟΚΙΜΗ · ' : '') + REMIND_SUBJECT, '🔔 ΥΠΕΝΘΥΜΙΣΗ\n' + lead + '\n\n' + m.text,
    { htmlBody: html, attachments: [pdf], name: CONFIG.SENDER_NAME }).send();
}
function sendReminderTestToMe() {
  if (needWebApp_()) return;
  const list = rows_().list, todo = needRemind_(list);
  const r = Object.assign({}, todo[0] || list.find(x => x.email), { _test: true });
  sendRemind_(me_(), r, letter_());
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 11Α Δοκιμαστικό υπενθύμισης',
    'Στάλθηκε στο ' + me_() + ' με τα στοιχεία του ' + r.name + '.\n\nΜέλη που δεν απάντησαν (κατάσταση «' + S.SENT + '») και θα λάβουν την υπενθύμιση με το ΚΟΥΜΠΙ 11Β: ' +
    todo.length + '.\nΤα μέλη ΔΕΝ έλαβαν τίποτα.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function sendReminders() {
  const ui = SpreadsheetApp.getUi();
  if (needWebApp_()) return;
  const { sh, col, list } = rows_();
  const todo = needRemind_(list);
  if (!todo.length) { ui.alert('Δεν υπάρχουν μέλη χωρίς απάντηση (ή έχουν ήδη λάβει υπενθύμιση σήμερα).'); return; }
  const n = Math.min(todo.length, CONFIG.MAX_PER_RUN, Math.max(0, MailApp.getRemainingDailyQuota() - 2));
  if (n === 0) { ui.alert('Το σημερινό όριο αποστολών του Gmail εξαντλήθηκε. Δοκιμάστε ξανά αύριο.'); return; }
  const ok = ui.alert('ΚΟΥΜΠΙ 11Β Υπενθύμιση',
    'Θα σταλεί τώρα υπενθύμιση σε ' + n + ' μέλη που δεν έχουν απαντήσει' + (todo.length > n ? ' (από ' + todo.length + '· τα υπόλοιπα αύριο)' : '') + ':\n\n' +
    todo.slice(0, n).map(r => '• ' + String(r.name).trim()).join('\n') + '\n\nΈχετε δει το δοκιμαστικό (ΚΟΥΜΠΙ 11Α); Συνέχεια;', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const pdf = letter_(), stamp = REMIND_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  let sent = 0, failed = 0;
  for (const r of todo.slice(0, n)) {
    try {
      const msg = sendRemind_(String(r.email).trim(), r, pdf);
      set_(sh, col, r, 'thread_id', threads_(r).concat(msg.getThread().getId()).filter((x, i, a) => a.indexOf(x) === i).join(','));
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), stamp].filter(Boolean).join(' · '));
      sent++;
    } catch (e) {
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), stamp + ' ΑΠΕΤΥΧΕ: ' + (e.message || e)].filter(Boolean).join(' · '));
      failed++;
    }
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG.PAUSE_MS);
  }
  ensureHourlyCheck_();
  ui.alert('ΚΟΥΜΠΙ 11Β Ολοκληρώθηκε', 'Στάλθηκαν ' + sent + ' υπενθυμίσεις.' + (failed ? '\nΑπέτυχαν ' + failed + ' (δείτε τη στήλη Σημειώσεις).' : '') +
    (todo.length - sent - failed > 0 ? '\n\nΑπομένουν ' + (todo.length - sent - failed) + '. Πατήστε ξανά ΚΟΥΜΠΙ 11Β αύριο.' : '') +
    '\n\nΟι απαντήσεις καταγράφονται αυτόματα (φόρμα: αμέσως · email: κάθε 30 λεπτά).', ui.ButtonSet.OK);
}

/* ΚΟΥΜΠΙ 12 (ΕΚΔΟΣΗ 16): εσωτερική λίστα προς τη Γραμματεία, με ένα πάτημα, χωρίς ερώτηση επιβεβαίωσης.
 * Πηγαίνει ΜΟΝΟ στο REPORT_TO (όχι στα μέλη). 12Α: κατάσταση «Στάλθηκε» (δεν απάντησαν) · 12Β: «Αρνήθηκε». */
const REPORT_TO = 'i.benetatos@gmail.com';
function reportHtml_(title, color, intro, list) {
  const td = 'padding:10px 8px;', th = (t, f) => '<th style="' + td + 'font-size:' + (f || 18) + 'px;text-align:left;">' + t + '</th>';
  const rows = list.map((r, i) => {
    const phone = String(r.phone || '').trim(), mail = String(r.email || '').trim();
    return '<tr style="background:' + (i % 2 ? '#f6f2f8' : '#ffffff') + '">' +
      '<td style="' + td + 'font-size:18px;color:#777;">' + (i + 1) + '</td>' +
      '<td style="' + td + 'font-size:20px;font-weight:bold;color:' + color + ';">' + esc_(String(r.name).trim()) +
        '<div style="font-size:14px;font-weight:normal;color:#5e5265;">' + esc_(conclaveLabel_(r.conclave)) + '</div>' +
        (r._note ? '<div style="font-size:15px;font-weight:bold;color:#e65100;">' + esc_(r._note) + '</div>' : '') + '</td>' +
      '<td style="' + td + 'font-size:18px;"><a href="mailto:' + esc_(mail) + '" style="color:#1a4fa0;">' + esc_(mail) + '</a></td>' +
      '<td style="' + td + 'font-size:20px;font-weight:bold;white-space:nowrap;"><a href="tel:' + esc_(phone.replace(/\s+/g, '')) + '" style="color:#1b5e20;text-decoration:none;">' + esc_(phone) + '</a></td></tr>';
  }).join('');
  return '<div style="font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;max-width:900px;">' +
    '<h1 style="font-size:28px;color:' + color + ';margin:0 0 8px;">' + esc_(title) + '</h1>' +
    '<p style="font-size:18px;margin:0 0 14px;">' + intro + ': <b>' + list.length + '</b></p>' +
    '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;border:1px solid #e6dfeb;">' +
    '<tr style="background:' + color + ';color:#fff;">' + th('#', 16) + th('Ονοματεπώνυμο') + th('Email') + th('Κινητό') + '</tr>' + rows + '</table>' +
    '<p style="font-size:15px;margin:16px 0 0;">Με αδελφικούς χαιρετισμούς,<br>' + esc_(CONFIG.SENDER_NAME) + '</p></div>';
}
function reportText_(title, intro, list) {
  return title + '\n\n' + intro + ': ' + list.length + '\n\n' + list.map((r, i) => (i + 1) + '. ' + String(r.name).trim() + ' (' + conclaveLabel_(r.conclave) + ')\n' +
    '   Email: ' + String(r.email || '').trim() + '\n   Κινητό: ' + String(r.phone || '').trim() + (r._note ? '\n   Σημείωση: ' + r._note : '')).join('\n\n') +
    '\n\nΜε αδελφικούς χαιρετισμούς,\n' + CONFIG.SENDER_NAME;
}
function sendReport_(button, status, title, color, intro, noteOf) {
  const ui = SpreadsheetApp.getUi();
  const list = rows_().list.filter(r => r.status === status)
    .sort((a, b) => String(a.name).trim().localeCompare(String(b.name).trim(), 'el'))
    .map(r => Object.assign({}, r, { _note: noteOf ? noteOf(r) : '' }));
  if (!list.length) { ui.alert(button, 'Δεν υπάρχει κανείς με κατάσταση «' + status + '». Δεν στάλθηκε email.', ui.ButtonSet.OK); return; }
  GmailApp.sendEmail(REPORT_TO, title, reportText_(title, intro, list),
    { htmlBody: reportHtml_(title, color, intro, list), name: CONFIG.SENDER_NAME });
  ui.alert(button, 'Στάλθηκε στο ' + REPORT_TO + ' με θέμα «' + title + '».\nΆτομα στη λίστα: ' + list.length + '.', ui.ButtonSet.OK);
}
function sendNoReplyReport() {
  sendReport_('ΚΟΥΜΠΙ 12Α', S.SENT, 'ΔΕΝ ΕΧΟΥΝ ΑΠΑΝΤΗΣΕΙ ΓΙΑ ΤΟ PILGRIM', '#470a6f',
    'Αδελφοί που έλαβαν την πρόσκληση αλλά δεν έχουν απαντήσει ακόμη');
}
function sendDeclinedReport() {
  // Σημείωση δίπλα στο όνομα όταν οι Σημειώσεις αναφέρουν ότι δεν είναι ακόμη Α’ Άρχων / μελλοντικό μέλος.
  sendReport_('ΚΟΥΜΠΙ 12Β', S.DEC, 'ΟΣΟΙ ΑΡΝΗΘΗΚΑΝ ΓΙΑ PILGRIM', '#c62828', 'Αδελφοί που αρνήθηκαν την πρόσκληση',
    r => /Άρχων|ΑΡΧΩΝ|ΜΕΛΛΟΝΤΙΚΟ/i.test(String(r.notes || '')) ? 'Δεν ήταν Α΄ Άρχων — μελλοντικό μέλος' : '');
}

/* ΚΟΥΜΠΙ 13 (ΕΚΔΟΣΗ 17): επιβεβαίωση προς όσους αποδέχτηκαν και έχουν ΠΛΗΡΗ στοιχεία, ότι τα λάβαμε όλα
 * και θα συμπληρωθεί η αγγλική αίτηση. Φεύγει ΜΙΑ φορά: η ημερομηνία γράφεται στη στήλη «Επιβεβαίωση στοιχείων»
 * (και στις Σημειώσεις) και όποιος την έχει δεν ξαναλαμβάνει. Θέμα: «ΟΝΟΜΑΤΕΠΩΝΥΜΟ · Pilgrim Preceptors – ΕΠΙΒΕΒΑΙΩΣΗ – confirmation». */
const FULLCONF_COL = 'Επιβεβαίωση στοιχείων';
const FULLCONF_NOTE = 'Επιβεβαίωση στοιχείων';
const FULLCONF_SUBJECT = 'Pilgrim Preceptors – ΕΠΙΒΕΒΑΙΩΣΗ – confirmation';
const FULLCONF_IMG = CONFIG.SITE + 'assets/emblem/pilgrim-preceptors-confirmation.png';
function fullConfDone_(r) {
  return !!String(r.fullConf || '').trim() || String(r.notes || '').indexOf(FULLCONF_NOTE) >= 0;
}
function needFullConf_(list) {
  return list.filter(r => r.status === S.ACC && String(r.email || '').trim() && !missing_(r).length && !fullConfDone_(r));
}
function ensureFullConfCol_(sh, col) {
  if (col.fullConf != null) return;
  const c = sh.getLastColumn() + 1;
  sh.getRange(1, c).setValue(FULLCONF_COL).setFontWeight('bold').setFontColor('#1b5e20');
  sh.getRange(1, c, Math.max(sh.getMaxRows(), 2), 1).setNumberFormat('@');
  col.fullConf = c - 1;
}
function buildFullConf_(r) {
  const name = String(r.name).trim(), conclave = conclaveLabel_(r.conclave);
  const dob = normDob_(r.dob) || tidy_(r.dob);
  const addr = [tidy_(r.street), tidy_(r.city), tidy_(r.postcode)].filter(Boolean).join(', ');
  const items = [
    ['Στοά (Σεβάσμιος)', 'Lodge (Worshipful Master)', tidy_(r.lodge)],
    ['Περιστύλιο (Πρώτος Άρχων)', 'Royal Arch Chapter (First Principal)', tidy_(r.chapter)],
    ['Ημερομηνία γέννησης', 'Date of birth', dob],
    ['Διεύθυνση', 'Address', addr]
  ];
  const rows = items.map(x => '<tr><td style="padding:9px 12px;border-bottom:1px solid #eee8f0;font-size:13px;color:#5e5265;width:42%;">' + esc_(x[0]) +
    '<br><span style="font-size:11px;color:#8a7f90;">' + esc_(x[1]) + '</span></td>' +
    '<td style="padding:9px 12px;border-bottom:1px solid #eee8f0;font-size:15px;font-weight:bold;color:#292333;">' + esc_(x[2]) + '</td></tr>').join('');
  const html = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#292333;"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e6dfeb;border-radius:8px;overflow:hidden;">' +
    '<tr><td bgcolor="#470a6f" style="background:#470a6f;padding:22px;text-align:center;border-bottom:5px solid #c9a34a;">' +
    '<img src="' + FULLCONF_IMG + '" width="180" alt="Pilgrim Preceptors" style="display:block;margin:0 auto 10px;width:180px;max-width:100%;">' +
    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:bold;color:#fff;">REGION HELLAS</div>' +
    '<div style="font-size:15px;font-weight:bold;letter-spacing:2px;color:#f2c94c;margin-top:6px;">ΕΠΙΒΕΒΑΙΩΣΗ · CONFIRMATION</div></td></tr>' +
    '<tr><td style="padding:24px 28px;">' +
    '<p style="font-size:16px;margin:0 0 12px;">Αγαπητέ Αδελφέ <strong>' + esc_(name) + '</strong>,</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px;"><tr><td bgcolor="#e8f5e9" style="background:#e8f5e9;border:2px solid #1b7f3b;border-radius:10px;padding:14px 16px;font-size:16px;line-height:1.55;color:#1b5e20;">' +
    '<strong>✔ Λάβαμε όλα τα στοιχεία σας.</strong><br>Με αυτά θα συμπληρωθεί η <strong>αγγλική αίτηση</strong> ως Ιδρυτικού Μέλους του <strong>' + esc_(conclave) + '</strong>. Δεν χρειάζεται να στείλετε κάτι άλλο.</td></tr></table>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e6dfeb;border-radius:8px;margin:0 0 14px;">' + rows + '</table>' +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:0 0 14px;">Αν κάποιο στοιχείο δεν είναι σωστό, απαντήστε σε αυτό το email με τη διόρθωση.</p>' +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:0 0 16px;font-style:italic;">Dear Brother, we have received all your details. They will be used to complete your English application as a Founding Member. ' +
    'If anything above is incorrect, please reply to this email.</p>' +
    '<p style="font-size:14px;margin:0;">Με αδελφικούς χαιρετισμούς,<br><strong>' + esc_(CONFIG.SIGNATURE_NAME) + '</strong><br><span style="color:#5e5265;font-size:13px;">' + esc_(CONFIG.SIGNATURE_ROLE) + '</span></p>' +
    '</td></tr></table></td></tr></table>';
  const text = 'Αγαπητέ Αδελφέ ' + name + ',\n\n✔ Λάβαμε όλα τα στοιχεία σας. Με αυτά θα συμπληρωθεί η αγγλική αίτηση ως Ιδρυτικού Μέλους του ' + conclave +
    '. Δεν χρειάζεται να στείλετε κάτι άλλο.\n\n' + items.map(x => x[0] + ': ' + x[2]).join('\n') +
    '\n\nΑν κάποιο στοιχείο δεν είναι σωστό, απαντήστε σε αυτό το email με τη διόρθωση.\n\n' +
    'Dear Brother, we have received all your details. They will be used to complete your English application as a Founding Member.\n\n' +
    'Με αδελφικούς χαιρετισμούς,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE + '\n';
  return { html, text };
}
function fullConfSubject_(r) { return String(r.name).trim() + ' · ' + FULLCONF_SUBJECT; }
function sendFullConf_(to, r) {
  const m = buildFullConf_(r);
  GmailApp.sendEmail(to, (r._test ? 'ΔΟΚΙΜΗ · ' : '') + fullConfSubject_(r), m.text, { htmlBody: m.html, name: CONFIG.SENDER_NAME });
}
function sendFullConfTestToMe() {
  const { sh, col, list } = rows_();
  refreshMissing_(sh, col, list);
  const todo = needFullConf_(list);
  const base = todo[0] || list.find(x => x.status === S.ACC && !missing_(x).length);
  if (!base) { SpreadsheetApp.getUi().alert('Δεν υπάρχει μέλος με πλήρη στοιχεία.'); return; }
  const r = Object.assign({}, base, { _test: true });
  sendFullConf_(me_(), r);
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 13Α Δοκιμαστικό επιβεβαίωσης', 'Στάλθηκε στο ' + me_() + ' το email που θα λάβει ο ' + r.name + '.\n\n' +
    'Μέλη με πλήρη στοιχεία που ΔΕΝ έχουν λάβει ακόμη επιβεβαίωση (θα τη λάβουν με το ΚΟΥΜΠΙ 13Β): ' + todo.length +
    '.\nΤα μέλη ΔΕΝ έλαβαν τίποτα.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function sendFullConfirmations() {
  const ui = SpreadsheetApp.getUi();
  const { sh, col, list } = rows_();
  refreshMissing_(sh, col, list);
  const todo = needFullConf_(list);
  if (!todo.length) { ui.alert('ΚΟΥΜΠΙ 13Β', 'Δεν υπάρχει νέο μέλος με πλήρη στοιχεία. Όσοι έχουν πλήρη στοιχεία έχουν ήδη λάβει επιβεβαίωση.', ui.ButtonSet.OK); return; }
  const n = Math.min(todo.length, CONFIG.MAX_PER_RUN, Math.max(0, MailApp.getRemainingDailyQuota() - 2));
  if (n === 0) { ui.alert('Το σημερινό όριο αποστολών του Gmail εξαντλήθηκε. Δοκιμάστε ξανά αύριο.'); return; }
  const ok = ui.alert('ΚΟΥΜΠΙ 13Β Επιβεβαίωση πλήρων στοιχείων',
    'Θα σταλεί επιβεβαίωση σε ' + n + ' μέλη με πλήρη στοιχεία' + (todo.length > n ? ' (από ' + todo.length + '· τα υπόλοιπα αύριο)' : '') + ':\n\n' +
    todo.slice(0, n).map(r => '• ' + String(r.name).trim()).join('\n') + '\n\nΚάθε μέλος τη λαμβάνει μία μόνο φορά. Συνέχεια;', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  ensureFullConfCol_(sh, col);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  let sent = 0, failed = 0;
  for (const r of todo.slice(0, n)) {
    try {
      sendFullConf_(String(r.email).trim(), r);
      set_(sh, col, r, 'fullConf', stamp);
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), FULLCONF_NOTE + ' ' + stamp].filter(Boolean).join(' · '));
      sent++;
    } catch (e) {
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), 'Επιβεβαίωση ΑΠΕΤΥΧΕ ' + stamp + ': ' + (e.message || e)].filter(Boolean).join(' · '));
      failed++;
    }
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG.PAUSE_MS);
  }
  ui.alert('ΚΟΥΜΠΙ 13Β Ολοκληρώθηκε', 'Στάλθηκαν ' + sent + ' επιβεβαιώσεις.' + (failed ? '\nΑπέτυχαν ' + failed + ' (δείτε τη στήλη Σημειώσεις).' : '') +
    (todo.length - sent - failed > 0 ? '\n\nΑπομένουν ' + (todo.length - sent - failed) + '. Πατήστε ξανά ΚΟΥΜΠΙ 13Β αύριο.' : '') +
    '\n\nΗ ημερομηνία γράφτηκε στη στήλη «' + FULLCONF_COL + '». Όποιος την έχει δεν ξαναλαμβάνει.', ui.ButtonSet.OK);
}

/* ΚΟΥΜΠΙ 7 ζήτηση στοιχείων Στοάς / Περιστυλίου από όσους αποδέχτηκαν χωρίς αυτά */
const DETAILS_NOTE = 'Ζήτηση στοιχείων';
const DETAILS_SUBJECT = 'Pilgrim Preceptors – Στοιχεία Ιδρυτικού Μέλους';
function needDetails_(list) {
  return list.filter(r => r.status === S.ACC && r.email &&
    ['lodge', 'chapter', 'dob', 'street', 'city', 'postcode'].some(k => !String(r[k] || '').trim()) &&
    String(r.notes || '').indexOf(DETAILS_NOTE) < 0);
}
function buildDetailsEmail_(r) {
  const conclave = conclaveLabel_(r.conclave), form = formUrl_(r, true), name = String(r.name).trim();
  const box = f => '<tr><td bgcolor="' + f.bg + '" style="background:' + f.bg + ';border:3px solid ' + f.color + ';border-radius:10px;padding:12px 16px;">' +
    '<div style="font-size:15px;font-weight:800;color:' + f.color + ';">' + f.label + '</div>' +
    '<div style="font-size:13px;color:#5e5265;margin-top:3px;">Όνομα και αριθμός · Έτος</div></td></tr><tr><td style="height:10px"></td></tr>';
  const html = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#292333;"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e6dfeb;border-radius:8px;overflow:hidden;">' +
    '<tr><td bgcolor="#470a6f" style="background:#470a6f;padding:22px;text-align:center;border-bottom:5px solid #c9a34a;">' +
    '<img src="' + CONFIG.EMBLEM + '" width="110" alt="" style="display:block;margin:0 auto 10px;width:110px;">' +
    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:bold;color:#fff;">REGION HELLAS</div></td></tr>' +
    '<tr><td style="padding:24px 28px;">' +
    '<p style="font-size:16px;margin:0 0 12px;">Αγαπητέ Αδελφέ <strong>' + esc_(name) + '</strong>,</p>' +
    '<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Σας ευχαριστούμε θερμά για την αποδοχή σας ως <strong>Ιδρυτικό Μέλος</strong> του <strong>' + esc_(conclave) + '</strong>, η οποία έχει ήδη καταχωρηθεί.</p>' +
    '<p style="font-size:15px;line-height:1.6;margin:0 0 16px;">Για την ολοκλήρωση του φακέλου του Conclave χρειαζόμαστε ακόμη τα παρακάτω στοιχεία:</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' + box(FIELDS.lodge) + box(FIELDS.chapter) +
    '</table>' + personalBox_() +
    '<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:10px auto 18px;"><tr><td bgcolor="#1b7f3b" style="background:#1b7f3b;border-radius:10px;">' +
    '<a href="' + form + '" target="_blank" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;letter-spacing:1px;">✔ ΣΥΜΠΛΗΡΩΣΗ ΣΤΟΙΧΕΙΩΝ</a></td></tr></table>' +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:0 0 16px;text-align:center;">Χρειάζεται λιγότερο από ένα λεπτό. Τα στοιχεία καταχωρούνται αμέσως.<br>' +
    'Please click the button to add the Lodge of which you were Worshipful Master, the Royal Arch Chapter of which you served / serve as First Principal, your date of birth and your address (street and number, city, post code).</p>' +
    '<p style="font-size:14px;margin:0;">Με αδελφικούς χαιρετισμούς,<br><strong>' + esc_(CONFIG.SIGNATURE_NAME) + '</strong><br><span style="color:#5e5265;font-size:13px;">' + esc_(CONFIG.SIGNATURE_ROLE) + '</span></p>' +
    '</td></tr></table></td></tr></table>';
  const text = 'Αγαπητέ Αδελφέ ' + name + ',\n\nΣας ευχαριστούμε θερμά για την αποδοχή σας ως Ιδρυτικό Μέλος του ' + conclave + ', η οποία έχει ήδη καταχωρηθεί.\n\n' +
    'Για την ολοκλήρωση του φακέλου χρειαζόμαστε ακόμη:\n- ' + FIELDS.lodge.label + ': όνομα και αριθμός, έτος\n- ' + FIELDS.chapter.label + ': όνομα και αριθμός, έτος\n- Ημερομηνία γέννησης (ΗΗ/ΜΜ/ΕΕΕΕ)\n- Οδός και αριθμός, Πόλη, Τ.Κ.\n\n' +
    'ΦΟΡΜΑ ΣΥΜΠΛΗΡΩΣΗΣ (ένα λεπτό, καταχωρείται αμέσως):\n' + form + '\n\n' +
    'Με αδελφικούς χαιρετισμούς,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE + '\n';
  return { html, text };
}
function sendDetails_(to, r) {
  const m = buildDetailsEmail_(r);
  return GmailApp.sendEmail(to, (r._test ? 'ΔΟΚΙΜΗ · ' : '') + DETAILS_SUBJECT, m.text, { htmlBody: m.html, name: CONFIG.SENDER_NAME });
}
function sendDetailsTestToMe() {
  if (needWebApp_()) return;
  const list = rows_().list, todo = needDetails_(list);
  const r = Object.assign({}, todo[0] || list.find(x => x.status === S.ACC) || list[0], { _test: true });
  sendDetails_(me_(), r);
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 7Α Δοκιμαστικό',
    'Στάλθηκε στο ' + me_() + ' με τα στοιχεία του ' + r.name + '.\n\nΠατήστε το πράσινο κουμπί και συμπληρώστε τη φόρμα: η δοκιμή γράφεται στην καρτέλα «Δοκιμές», όχι στη γραμμή του μέλους.\n\n' +
    'Μέλη (με «Αποδέχτηκε») στα οποία λείπει κάποιο στοιχείο και θα λάβουν το email με το ΚΟΥΜΠΙ 7Β: ' + todo.length + '.\nΤα μέλη ΔΕΝ έλαβαν τίποτα.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function sendDetailsRequests() {
  const ui = SpreadsheetApp.getUi();
  if (needWebApp_()) return;
  const { sh, col, list } = rows_();
  ensureFieldCols_(sh, col);
  const todo = needDetails_(list);
  if (!todo.length) { ui.alert('Όλα τα μέλη που αποδέχτηκαν έχουν ήδη στοιχεία ή έχουν ήδη λάβει το email.'); return; }
  const n = Math.min(todo.length, CONFIG.MAX_PER_RUN, Math.max(0, MailApp.getRemainingDailyQuota() - 2));
  if (n === 0) { ui.alert('Το σημερινό όριο αποστολών του Gmail εξαντλήθηκε. Δοκιμάστε ξανά αύριο.'); return; }
  const ok = ui.alert('ΚΟΥΜΠΙ 7Β Ζήτηση στοιχείων',
    'Θα σταλεί τώρα email σε ' + n + ' μέλη που αποδέχτηκαν και τους λείπει κάποιο στοιχείο (Στοά, Περιστύλιο, ημερομηνία γέννησης, οδός, πόλη, Τ.Κ.)' +
    (todo.length > n ? ' (από ' + todo.length + '· τα υπόλοιπα αύριο)' : '') + '.\n\nΈχετε δει το δοκιμαστικό (ΚΟΥΜΠΙ 7Α); Συνέχεια;', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const stamp = DETAILS_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  let sent = 0, failed = 0;
  for (const r of todo.slice(0, n)) {
    try { sendDetails_(String(r.email).trim(), r); sent++;
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), stamp].filter(Boolean).join(' · '));
      setLastMail_(sh, col, r, stamp.slice(DETAILS_NOTE.length + 1));
    } catch (e) {
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), DETAILS_NOTE + ': σφάλμα ' + (e.message || e)].filter(Boolean).join(' · '));
      failed++;
    }
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG.PAUSE_MS);
  }
  ensureHourlyCheck_();
  ui.alert('Ολοκληρώθηκε', 'Στάλθηκαν ' + sent + ' email.' + (failed ? '\nΑπέτυχαν ' + failed + ' (δείτε τη στήλη Σημειώσεις).' : '') +
    '\n\nΌ,τι συμπληρώνουν γράφεται αυτόματα στις στήλες Στοά, Περιστύλιο, Ημερομηνία γέννησης, Οδός και αριθμός, Πόλη, Τ.Κ. Όσοι έλαβαν ήδη το email δεν ξαναστέλνονται.', ui.ButtonSet.OK);
}

/* ΚΟΥΜΠΙ 8 ειδοποιήσεις WhatsApp. Τρεις τρόποι στο ίδιο παράθυρο:
 *  📣 Σε όλους μαζί: αρχείο επαφών (.vcf) στο Drive + ένα κοινό μήνυμα για «Λίστα μετάδοσης» στο κινητό.
 *  ▶ Γρήγορη σειρά: ένα κουμπί ανοίγει τον επόμενο στην ΙΔΙΑ καρτέλα WhatsApp Web, πατάτε μόνο Enter.
 *  📋 Λίστα: ένα κουμπί ανά μέλος (όπως πριν).
 * Δεν χρησιμοποιεί το Gmail. Στις Σημειώσεις γράφεται «WhatsApp …» ώστε να φαίνεται σε ποιους στάλθηκε. */
const WA_NOTE = 'WhatsApp';
function waNumber_(phone) {
  let d = String(phone || '').replace(/[^\d+]/g, '');
  if (d.indexOf('+') === 0) d = d.slice(1); else if (d.indexOf('00') === 0) d = d.slice(2);
  else if (/^69\d{8}$/.test(d) || /^2\d{9}$/.test(d)) d = '30' + d;
  return /^\d{10,15}$/.test(d) ? d : '';
}
function waSign_() {
  return '\n\nΓενικές πληροφορίες:\n' + CONFIG.SITE + '#home' +
    '\n\nΜε αδελφικούς χαιρετισμούς,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE;
}
function waText_(r, kind) {
  const conclave = conclaveLabel_(r.conclave), email = String(r.email || '').trim();
  if (kind === 'missing') {
    const need = missing_(r);
    return 'Αγαπητέ Αδελφέ ' + String(r.name).trim() + ',\n\n' + missingIntro_(r, need) + '\n' + need.map(k => '• ' + MISSING_LABEL[k]).join('\n') +
      '\n\nΣυμπληρώστε ' + (need.length > 1 ? 'τα' : 'το') + ' εδώ (1 λεπτό), καταχωρούνται αυτόματα:\n' + formUrl_(r, 2) + waSign_();
  }
  if (kind === 'details')
    return 'Αγαπητέ Αδελφέ ' + String(r.name).trim() + ',\n\nσας στείλαμε email' + (email ? ' στο ' + email : '') +
      ' με θέμα «' + DETAILS_SUBJECT + '», για να συμπληρώσετε Στοά, Περιστύλιο, ημερομηνία γέννησης και διεύθυνση.' +
      ' Αν δεν το βρίσκετε, δείτε και στα Ανεπιθύμητα ή στις Προωθήσεις.\n\nΜπορείτε να τα συμπληρώσετε και απευθείας εδώ (1 λεπτό):\n' +
      formUrl_(r, true) + waSign_();
  return 'Αγαπητέ Αδελφέ ' + String(r.name).trim() + ',\n\nσας στείλαμε email' + (email ? ' στο ' + email : '') +
    ' με θέμα «' + CONFIG.SUBJECT + '»: την προσωπική πρόσκληση να γίνετε Ιδρυτικό Μέλος του ' + conclave + '.' +
    ' Αν δεν το βρίσκετε, δείτε και στα Ανεπιθύμητα ή στις Προωθήσεις.\n\nΜπορείτε να απαντήσετε και απευθείας εδώ (1 λεπτό):\n' +
    formUrl_(r) + waSign_();
}
/** Κοινό μήνυμα για λίστα μετάδοσης: χωρίς προσωπικό σύνδεσμο, παραπέμπει στο κουμπί του email. */
function waGroupText_(kind) {
  if (kind === 'missing')
    return 'Αγαπητέ Αδελφέ,\n\nστη δήλωση αποδοχής σας ως Ιδρυτικού Μέλους χρειάζεται ακόμη να συμπληρωθούν κάποια στοιχεία.' +
      ' Σας στείλαμε email με θέμα «' + MISSING_SUBJECT + '», με μόνο τα πεδία που λείπουν. Αν δεν το βρίσκετε, δείτε και στα Ανεπιθύμητα (Spam) ή στις Προωθήσεις.' +
      '\n\nΠατήστε «ΣΥΜΠΛΗΡΩΣΗ» μέσα στο email (1 λεπτό), τα στοιχεία καταχωρούνται αυτόματα.' + waSign_();
  if (kind === 'details')
    return 'Αγαπητέ Αδελφέ,\n\nσας στείλαμε email με θέμα «' + DETAILS_SUBJECT + '», για να συμπληρώσετε Στοά, Περιστύλιο,' +
      ' ημερομηνία γέννησης και διεύθυνση. Αν δεν το βρίσκετε, δείτε και στα Ανεπιθύμητα (Spam) ή στις Προωθήσεις.' +
      '\n\nΠατήστε το κουμπί μέσα στο email και συμπληρώστε τα στοιχεία σας (1 λεπτό).' + waSign_();
  return 'Αγαπητέ Αδελφέ,\n\nσας στείλαμε email με θέμα «' + CONFIG.SUBJECT + '»: την προσωπική σας πρόσκληση να γίνετε' +
    ' Ιδρυτικό Μέλος του Conclave σας στο Pilgrim Preceptors. Αν δεν το βρίσκετε, δείτε και στα Ανεπιθύμητα (Spam) ή στις Προωθήσεις.' +
    '\n\nΓια να απαντήσετε, πατήστε το πράσινο κουμπί μέσα στο email (1 λεπτό).' + waSign_();
}
function waGroups_(list) {
  const waDate = r => (String(r.notes || '').match(/WhatsApp (\d{2}\/\d{2}(?:\/\d{4})? \d{2}:\d{2})/) || [])[1] || '';
  const item = (r, kind) => ({ id: String(r.id), name: String(r.name).trim(), conclave: conclaveLabel_(r.conclave),
    phone: String(r.phone || ''), wa: waNumber_(r.phone), text: waText_(r, kind), done: waDate(r) });
  return [
    { key: 'invite', title: 'Πρόσκληση: στάλθηκε, χωρίς απάντηση', all: waGroupText_('invite'),
      items: list.filter(r => r.status === S.SENT).map(r => item(r, 'invite')) },
    { key: 'details', title: 'Ζήτηση στοιχείων (ΚΟΥΜΠΙ 7): στάλθηκε, λείπουν στοιχεία', all: waGroupText_('details'),
      items: list.filter(r => r.status === S.ACC && String(r.notes || '').indexOf(DETAILS_NOTE) >= 0 &&
        ['lodge', 'chapter', 'dob', 'street', 'city', 'postcode'].some(k => !String(r[k] || '').trim())).map(r => item(r, 'details')) },
    { key: 'missing', title: 'Λείπουν στοιχεία (ΚΟΥΜΠΙ 9): μόνο τα κενά πεδία', all: waGroupText_('missing'),
      items: list.filter(r => r.status === S.ACC && missing_(r).length).map(r => item(r, 'missing')) }
  ];
}
function showWhatsApp() {
  const groups = waGroups_(rows_().list);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{font:14px Arial,sans-serif;color:#292333;margin:0}
.top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
select,input,textarea{font:14px Arial;padding:6px;border:1px solid #cdbfa8;border-radius:6px}
.tabs{display:flex;gap:4px;border-bottom:2px solid #470a6f;margin-bottom:10px}
.tabs button{border:0;background:#efe8f3;color:#470a6f;padding:8px 12px;border-radius:6px 6px 0 0;cursor:pointer;font:bold 14px Arial}
.tabs button.on{background:#470a6f;color:#fff}
.pane{display:none}.pane.on{display:block}
.step{background:#f7f3f8;border-radius:8px;padding:10px 12px;margin-bottom:8px}.step b.n{color:#470a6f}
.btn{background:#470a6f;color:#fff;border:0;border-radius:6px;padding:8px 14px;font:bold 14px Arial;cursor:pointer}
.btn.g{background:#25d366}.btn.l{background:#fff;color:#470a6f;border:1px solid #470a6f}.btn:disabled{opacity:.5;cursor:default}
.big{font-size:18px;padding:14px 22px}
textarea{width:100%;box-sizing:border-box;height:150px;font-size:12px}
.row{display:flex;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid #eee}.row .n{flex:1}.row small,.muted{color:#6e6375}
a.wa{background:#25d366;color:#fff;text-decoration:none;font-weight:bold;padding:7px 12px;border-radius:6px;white-space:nowrap}
.row.done a.wa{background:#9ad7b0}.ok{color:#1f7a3a;font-size:12px;white-space:nowrap}.bad{color:#c62828;font-size:12px}
pre{white-space:pre-wrap;background:#fff;border:1px solid #eee;padding:8px;border-radius:6px;font:12px Arial;max-height:130px;overflow:auto}
</style></head><body>
<div class="top"><select id="g"></select><label><input type="checkbox" id="hide" checked> μόνο όσους δεν ειδοποιήθηκαν</label><span id="count" class="muted"></span></div>
<div class="tabs"><button data-p="bc" class="on">📣 Σε όλους μαζί</button><button data-p="seq">▶ Γρήγορη σειρά</button><button data-p="ls">📋 Ένας-ένας</button></div>

<div class="pane on" id="bc">
 <div class="step"><b class="n">1.</b> Φτιάξτε αρχείο επαφών με όλα τα κινητά της ομάδας (ονόματα «PP …»).<br>
  <button class="btn" id="mk" style="margin-top:6px">Φτιάξε αρχείο επαφών</button> <span id="mkres"></span></div>
 <div class="step"><b class="n">2.</b> Στο κινητό: ανοίξτε το αρχείο από το Google Drive → <b>Εισαγωγή στις Επαφές</b>.<br>
  Μετά στο WhatsApp: <b>⋮ → Νέα λίστα μετάδοσης</b> (iPhone: Συνομιλίες → Λίστες μετάδοσης) → γράψτε «PP» → επιλέξτε όλους → ✓.</div>
 <div class="step"><b class="n">3.</b> Αντιγράψτε το μήνυμα, επικολλήστε το στη λίστα και πατήστε Αποστολή. Φεύγει σε όλους μαζί, ο καθένας το λαμβάνει ιδιωτικά.<br>
  <textarea id="all" readonly></textarea><button class="btn g" id="copy">Αντιγραφή μηνύματος</button> <span id="cpres" class="ok"></span></div>
 <div class="step"><b class="n">4.</b> Μετά την αποστολή: <button class="btn l" id="markall">Σημείωσε τους ως ειδοποιημένους</button> <span id="mares" class="ok"></span></div>
 <p class="muted" style="font-size:12px">Η λίστα μετάδοσης φτάνει μόνο σε όσους έχουν αποθηκευμένο το δικό σας κινητό. Όσοι δεν το λάβουν (μένει ένα ✓ αντί για δύο), στείλτε τους από τη «Γρήγορη σειρά».</p>
</div>

<div class="pane" id="seq">
 <div class="top">Άνοιγμα σε: <select id="via"><option value="web">WhatsApp Web (υπολογιστής, ίδια καρτέλα)</option><option value="app">Εφαρμογή WhatsApp υπολογιστή</option><option value="me">wa.me (κινητό)</option></select></div>
 <div id="cur"></div>
 <p class="muted" style="font-size:12px">Πατάτε «▶ Άνοιγμα», στο WhatsApp πατάτε <b>Enter</b> (ή Αποστολή) και επιστρέφετε εδώ για τον επόμενο. Η καρτέλα του WhatsApp είναι πάντα η ίδια, δεν ανοίγουν νέες. Την πρώτη φορά συνδέστε το WhatsApp Web σκανάροντας τον κωδικό QR με το κινητό.</p>
</div>

<div class="pane" id="ls"><input id="q" placeholder="Αναζήτηση ονόματος" style="width:100%;box-sizing:border-box;margin-bottom:6px"><div id="list"></div></div>

<script>
var G=${JSON.stringify(groups).replace(/</g, '\\u003c')};
var $=function(i){return document.getElementById(i)};
G.forEach(function(g,i){var o=document.createElement("option");o.value=i;o.textContent=g.title+" ("+g.items.length+")";$("g").appendChild(o)});
function fold(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase()}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]})}
function grp(){return G[$("g").value]}
function pool(){var h=$("hide").checked;return grp().items.filter(function(x){return!(h&&x.done)})}
function url(x,via){var t=encodeURIComponent(x.text);
 if(via==="web")return"https://web.whatsapp.com/send?phone="+x.wa+"&text="+t;
 if(via==="app")return"whatsapp://send?phone="+x.wa+"&text="+t;return"https://wa.me/"+x.wa+"?text="+t}
function mark(x){google.script.run.withSuccessHandler(function(d){x.done=d;draw()}).markWhatsApp(x.id)}
var skip={};
function draw(){var g=grp(),p=pool(),ok=p.filter(function(x){return x.wa});
 $("count").textContent=g.items.length+" μέλη · ειδοποιήθηκαν: "+g.items.filter(function(x){return x.done}).length+" · με κινητό: "+g.items.filter(function(x){return x.wa}).length;
 $("all").value=g.all;$("mk").textContent="Φτιάξε αρχείο επαφών ("+ok.length+" κινητά)";$("mk").disabled=!ok.length;
 var q=ok.filter(function(x){return!x.done&&!skip[x.id]}),x=q[0];
 $("cur").innerHTML=x?"<div class=step><div style=\\"font-size:16px\\">Επόμενος: <b>"+esc(x.name)+"</b> <span class=muted>"+esc(x.conclave)+" · "+esc(x.phone)+"</span></div>"+
  "<div class=muted style=\\"margin:4px 0\\">Απομένουν "+q.length+"</div><pre>"+esc(x.text)+"</pre>"+
  "<button class=\\"btn g big\\" id=go>▶ Άνοιγμα στο WhatsApp</button> <button class=\\"btn l\\" id=sk>Παράλειψη</button></div>"
  :"<div class=step><b>✓ Τελείωσαν όλοι σε αυτή την ομάδα.</b></div>";
 if(x){$("go").onclick=function(){window.open(url(x,$("via").value),"pp_whatsapp");x.done="…";mark(x)};$("sk").onclick=function(){skip[x.id]=1;draw()}}
 var s=fold($("q").value.trim()),it=p.filter(function(x){return!s||fold(x.name).indexOf(s)>=0});
 $("list").innerHTML=it.map(function(x){var i=g.items.indexOf(x);return"<div class=\\"row"+(x.done?" done":"")+"\\"><div class=n><b>"+esc(x.name)+"</b><br><small>"+esc(x.conclave)+" · "+esc(x.phone)+"</small></div>"+
  (x.done?"<span class=ok>✓ "+esc(x.done)+"</span>":"")+
  (x.wa?"<a class=wa target=_blank href=\\""+url(x,"me")+"\\" data-i=\\""+i+"\\">WhatsApp</a>":"<span class=bad>χωρίς σωστό κινητό</span>")+"</div>"}).join("")||"<p>Κανένα μέλος.</p>"}
document.addEventListener("click",function(e){var a=e.target.closest("a.wa");if(!a)return;mark(grp().items[+a.dataset.i])});
document.querySelectorAll(".tabs button").forEach(function(b){b.onclick=function(){
 document.querySelectorAll(".tabs button,.pane").forEach(function(e){e.classList.remove("on")});b.classList.add("on");$(b.dataset.p).classList.add("on")}});
$("mk").onclick=function(){var ids=pool().filter(function(x){return x.wa}).map(function(x){return x.id});$("mk").disabled=true;$("mkres").textContent="Δημιουργία…";
 google.script.run.withSuccessHandler(function(r){$("mk").disabled=false;$("mkres").innerHTML="✓ "+r.count+" επαφές · <a target=_blank href=\\""+r.url+"\\">"+esc(r.name)+"</a>"})
 .withFailureHandler(function(e){$("mk").disabled=false;$("mkres").textContent="Σφάλμα: "+e.message}).waContacts(ids,grp().key)};
$("copy").onclick=function(){var t=$("all");t.select();var ok=false;try{ok=document.execCommand("copy")}catch(e){}
 if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(function(){$("cpres").textContent="✓ Αντιγράφηκε"},function(){});
 $("cpres").textContent=ok?"✓ Αντιγράφηκε":"Πατήστε Ctrl+C"};
$("markall").onclick=function(){var xs=pool().filter(function(x){return x.wa&&!x.done});if(!xs.length){$("mares").textContent="Κανείς για σημείωση";return}
 if(!confirm("Να σημειωθούν "+xs.length+" μέλη ως ειδοποιημένα μέσω λίστας μετάδοσης;"))return;$("mares").textContent="…";
 google.script.run.withSuccessHandler(function(d){xs.forEach(function(x){x.done=d});$("mares").textContent="✓ "+xs.length+" σημειώθηκαν";draw()})
 .markWhatsAppMany(xs.map(function(x){return x.id}))};
["g","hide"].forEach(function(i){$(i).addEventListener("change",function(){skip={};$("mkres").textContent="";$("mares").textContent="";draw()})});
$("q").addEventListener("input",draw);draw();
</script></body></html>`;
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(760).setHeight(600), 'ΚΟΥΜΠΙ 8 Ειδοποιήσεις WhatsApp');
}
/** Καλείται από το παράθυρο ΚΟΥΜΠΙ 8 όταν πατηθεί το κουμπί WhatsApp ενός μέλους. */
function markWhatsApp(id) { return markWhatsAppMany([id]); }
/** Σημειώνει πολλά μέλη μαζί (π.χ. μετά από λίστα μετάδοσης). */
function markWhatsAppMany(ids) {
  const want = {}; (ids || []).forEach(i => want[String(i).trim()] = 1);
  const { sh, col, list } = rows_();
  const when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM HH:mm');
  list.filter(r => want[String(r.id).trim()]).forEach(r =>
    set_(sh, col, r, 'notes', [String(r.notes || '').trim(), WA_NOTE + ' ' + when].filter(Boolean).join(' · ')));
  return when;
}
/** Φτιάχνει αρχείο επαφών (.vcf) στο Drive για τη λίστα μετάδοσης και επιστρέφει τον σύνδεσμο. */
function waContacts(ids, key) {
  const want = {}; (ids || []).forEach(i => want[String(i).trim()] = 1);
  const vc = s => String(s).replace(/[\;,]/g, m => '\\' + m);
  const cards = rows_().list.filter(r => want[String(r.id).trim()] && waNumber_(r.phone)).map(r => {
    const name = String(r.name).trim();
    return ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + vc('PP ' + name), 'N:' + vc(name) + ';PP;;;',
      'ORG:' + vc('Pilgrim Preceptors · ' + conclaveLabel_(r.conclave)), 'TEL;TYPE=CELL:+' + waNumber_(r.phone), 'END:VCARD'].join('\r\n');
  });
  if (!cards.length) throw new Error('Κανένα μέλος με σωστό κινητό.');
  const name = 'Region Hellas WhatsApp ' + ({ details: 'στοιχεία', missing: 'λείπουν' }[key] || 'πρόσκληση') + ' ' +
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd-MM HH.mm') + '.vcf';
  const file = DriveApp.createFile(name, cards.join('\r\n') + '\r\n', 'text/vcard');
  return { url: file.getUrl(), name: name, count: cards.length };
}

/* ΚΟΥΜΠΙ 9 Λείπουν στοιχεία: στήλη με ό,τι λείπει σε κάθε μέλος που αποδέχτηκε, και έξυπνο email / WhatsApp που ζητά
 * ΜΟΝΟ αυτά τα πεδία. Η απάντηση (φόρμα ή απάντηση στο email) γράφεται αυτόματα στη γραμμή του μέλους. */
const MISSING_COL = 'Λείπουν στοιχεία';
const MISSING_NOTE = 'Συμπλήρωση στοιχείων';
/* ΕΚΔΟΣΗ 15: στήλη με την ΤΕΛΕΥΤΑΙΑ φορά που στάλθηκε email για στοιχεία (ΚΟΥΜΠΙ 7Β «Ζήτηση στοιχείων» ή ΚΟΥΜΠΙ 9Γ/9Δ «Συμπλήρωση στοιχείων»). */
const LASTMAIL_COL = 'Τελευταίο email για στοιχεία';
const LASTMAIL_RE = /(?:Ζήτηση στοιχείων|Συμπλήρωση στοιχείων) (\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?/g;
/** «ηη/μμ/εεεε ωω:λλ» → αριθμός για σύγκριση (0 αν δεν είναι ημερομηνία). */
function stampKey_(v) {
  if (v instanceof Date) return +Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyyMMddHHmm');
  const m = String(v || '').match(/(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?/);
  return m ? +(m[3] + m[2] + m[1] + (m[4] || '00') + (m[5] || '00')) : 0;
}
/** Η τελευταία αποστολή email για στοιχεία, όπως φαίνεται στις Σημειώσεις. */
function lastMailFromNotes_(notes) {
  let best = '', key = 0, m;
  LASTMAIL_RE.lastIndex = 0;
  while ((m = LASTMAIL_RE.exec(String(notes || '')))) {
    const v = m[1] + '/' + m[2] + '/' + m[3] + (m[4] ? ' ' + m[4] + ':' + m[5] : ''), k = stampKey_(v);
    if (k > key) { key = k; best = v; }
  }
  return best;
}
function ensureLastMailCol_(sh, col) {
  if (col.lastMail != null) return;
  const c = sh.getLastColumn() + 1;
  sh.getRange(1, c).setValue(LASTMAIL_COL).setFontWeight('bold').setFontColor('#e65100');
  sh.getRange(1, c, Math.max(sh.getMaxRows(), 2), 1).setNumberFormat('@');
  col.lastMail = c - 1;
}
/** Γράφει την ημερομηνία αποστολής (κρατά πάντα την πιο πρόσφατη). */
function setLastMail_(sh, col, r, stamp) {
  ensureLastMailCol_(sh, col);
  if (stampKey_(stamp) >= stampKey_(r.lastMail)) set_(sh, col, r, 'lastMail', stamp);
}
const MISSING_SUBJECT = 'Pilgrim Preceptors – Συμπλήρωση στοιχείων δήλωσης αποδοχής';
const MISSING_KEYS = ['lodge', 'chapter', 'dob', 'street', 'city', 'postcode'];
const MISSING_LABEL = {
  lodge: 'Στοά όπου διατελέσατε Σεβάσμιος (όνομα, αριθμός, έτος)',
  chapter: 'Περιστύλιο Βασιλικής Αψίδος όπου διατελέσατε/είστε Πρώτος Άρχων (όνομα, αριθμός, έτος)',
  dob: 'Ημερομηνία γέννησης (ΗΗ/ΜΜ/ΕΕΕΕ)',
  street: 'Οδός και αριθμός', city: 'Πόλη', postcode: 'Τ.Κ.'
};
const MISSING_SHORT = { lodge: 'Στοά', chapter: 'Περιστύλιο', dob: 'Ημ. γέννησης', street: 'Οδός', city: 'Πόλη', postcode: 'Τ.Κ.' };
/** Ποια από τα απαιτούμενα πεδία λείπουν ή δεν είναι σωστά σε μια γραμμή. */
function missing_(r) {
  const s = k => tidy_(r[k]);
  const out = [];
  // ΕΚΔΟΣΗ 14: αρκεί το όνομα (π.χ. «ΔΗΜΗΤΡΑ αρ. 60»)· το έτος δεν είναι υποχρεωτικό για να θεωρηθούν πλήρη.
  ['lodge', 'chapter'].forEach(k => { if (blank_(r[k])) out.push(k); });
  if (!okDob_(r.dob)) out.push('dob');
  if (blank_(r.street)) out.push('street');
  if (blank_(r.city)) out.push('city');
  if (!okPostcode_(s('postcode'))) out.push('postcode');
  return out;
}
/** Γράφει τη στήλη «Λείπουν στοιχεία» (μόνο για όσους «Αποδέχτηκε»). Επιστρέφει πόσοι έχουν κενά. */
function refreshMissing_(sh, col, list) {
  ensureFieldCols_(sh, col);
  if (col.missing == null) {
    const c = sh.getLastColumn() + 1;
    sh.getRange(1, c).setValue(MISSING_COL).setFontWeight('bold').setFontColor('#c62828');
    col.missing = c - 1;
  }
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const vals = []; for (let i = 2; i <= last; i++) vals.push(['']);
  let n = 0, fixed = 0;
  list.forEach(r => {
    if (r.status !== S.ACC) return;
    // ΕΚΔΟΣΗ 12: ημερομηνία γραμμένη ως κείμενο σε άλλη μορφή (ή με κρυφούς χαρακτήρες) → γράφεται καθαρά ΗΗ/ΜΜ/ΕΕΕΕ.
    if (col.dob != null && !(r.dob instanceof Date) && String(r.dob || '') !== '') {
      const nd = normDob_(r.dob);
      if (nd && nd !== String(r.dob)) { sh.getRange(r._row, col.dob + 1).setNumberFormat('@').setValue(nd); r.dob = nd; fixed++; }
    }
    const m = missing_(r);
    if (m.length) n++;
    vals[r._row - 2] = [m.length ? m.map(k => MISSING_SHORT[k]).join(', ') : '✓ Πλήρη'];
    r.missing = vals[r._row - 2][0];
  });
  sh.getRange(2, col.missing + 1, vals.length, 1).setValues(vals);
  list.fixedDob = fixed;
  // ΕΚΔΟΣΗ 15: συμπλήρωση της στήλης «Τελευταίο email για στοιχεία» από τις Σημειώσεις (κρατά την πιο πρόσφατη ημερομηνία).
  ensureLastMailCol_(sh, col);
  const lm = []; for (let i = 2; i <= last; i++) lm.push(['']);
  list.forEach(r => {
    const fromNotes = lastMailFromNotes_(r.notes), cur = r.lastMail instanceof Date ?
      Utilities.formatDate(r.lastMail, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : String(r.lastMail || '').trim();
    r.lastMail = stampKey_(fromNotes) > stampKey_(cur) ? fromNotes : cur;
    lm[r._row - 2] = [r.lastMail];
  });
  sh.getRange(2, col.lastMail + 1, lm.length, 1).setValues(lm);
  refreshWaMissing_(sh, col, list);
  return n;
}
/* ΕΚΔΟΣΗ 20: στήλη «WhatsApp στοιχεία». Σε κάθε μέλος που αποδέχτηκε και του λείπουν στοιχεία, πράσινος σύνδεσμος
 * «📲 WhatsApp: Στοά, …». Πατώντας τον ανοίγει το WhatsApp του μέλους με έτοιμο το προσωπικό κείμενο (μόνο τα πεδία που λείπουν
 * + προσωπικός σύνδεσμος φόρμας). Πατάτε μόνο Αποστολή. Όταν συμπληρωθούν τα στοιχεία, ο σύνδεσμος σβήνει στο επόμενο ΚΟΥΜΠΙ 9Α. */
const WAMISS_COL = 'WhatsApp στοιχεία';
function waMissUrl_(r) {
  const wa = waNumber_(r.phone);
  return wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(waText_(r, 'missing')) : '';
}
function refreshWaMissing_(sh, col, list) {
  if (col.waMiss == null) {
    const c = sh.getLastColumn() + 1;
    sh.getRange(1, c).setValue(WAMISS_COL).setFontWeight('bold').setFontColor('#1b7f3b');
    col.waMiss = c - 1;
  }
  const last = sh.getLastRow();
  if (last < 2) return;
  const out = []; for (let i = 2; i <= last; i++) out.push([SpreadsheetApp.newRichTextValue().setText('').build()]);
  const green = SpreadsheetApp.newTextStyle().setForegroundColor('#1b7f3b').setBold(true).setUnderline(true).build();
  list.forEach(r => {
    if (r.status !== S.ACC) return;
    const need = missing_(r);
    if (!need.length) return;
    const url = waMissUrl_(r);
    const txt = url ? '📲 WhatsApp: ' + need.map(k => MISSING_SHORT[k]).join(', ') : '⚠ χωρίς σωστό κινητό';
    const b = SpreadsheetApp.newRichTextValue().setText(txt);
    if (url) b.setLinkUrl(url).setTextStyle(green);
    out[r._row - 2] = [b.build()];
  });
  sh.getRange(2, col.waMiss + 1, out.length, 1).setRichTextValues(out);
}
function needMissing_(list, all) {
  const today = MISSING_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  return list.filter(r => r.status === S.ACC && String(r.email || '').trim() && missing_(r).length &&
    (all || String(r.notes || '').indexOf(today) < 0));
}
/** Το κείμενο που ζητά μόνο τα πεδία που λείπουν. */
function missingIntro_(r, need) {
  return 'στη δήλωση αποδοχής σας ως Ιδρυτικού Μέλους του ' + conclaveLabel_(r.conclave) + ' χρειάζεται ακόμη να συμπληρωθ' +
    (need.length > 1 ? 'ούν τα πεδία:' : 'εί το πεδίο:');
}
/** Πρότυπο για απάντηση με email: το script διαβάζει αυτές τις γραμμές και τις περνά στο φύλλο. */
function missingTemplate_(need) {
  return need.map(k => FIELDS[k] ? FIELDS[k].label + ':\n' + SUB.name + ': \n' + SUB.year + ': ' : PERSONAL[k].label + ': ').join('\n');
}
function buildMissingEmail_(r, need) {
  const form = formUrl_(Object.assign({}, r, { _need: need }), 2), name = String(r.name).trim();
  const pills = need.map(k => '<tr><td style="padding:9px 14px;border:2px solid ' + (FIELDS[k] ? FIELDS[k].color : '#470a6f') + ';border-radius:8px;font-size:15px;font-weight:bold;color:' +
    (FIELDS[k] ? FIELDS[k].color : '#470a6f') + ';">• ' + esc_(MISSING_LABEL[k]) + '</td></tr><tr><td style="height:8px"></td></tr>').join('');
  const html = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#292333;"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e6dfeb;border-radius:8px;overflow:hidden;">' +
    '<tr><td bgcolor="#470a6f" style="background:#470a6f;padding:22px;text-align:center;border-bottom:5px solid #c9a34a;">' +
    '<img src="' + CONFIG.EMBLEM + '" width="110" alt="" style="display:block;margin:0 auto 10px;width:110px;">' +
    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:bold;color:#fff;">REGION HELLAS</div></td></tr>' +
    '<tr><td style="padding:24px 28px;">' +
    '<p style="font-size:16px;margin:0 0 12px;">Αγαπητέ Αδελφέ <strong>' + esc_(name) + '</strong>,</p>' +
    '<p style="font-size:15px;line-height:1.6;margin:0 0 14px;">' + esc_(missingIntro_(r, need)) + '</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' + pills + '</table>' +
    '<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:12px auto 16px;"><tr><td bgcolor="#1b7f3b" style="background:#1b7f3b;border-radius:10px;">' +
    '<a href="' + form + '" target="_blank" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;letter-spacing:1px;">✔ ΣΥΜΠΛΗΡΩΣΗ</a></td></tr></table>' +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:0 0 10px;text-align:center;">Η φόρμα δείχνει μόνο ' + (need.length > 1 ? 'αυτά τα πεδία' : 'αυτό το πεδίο') + ' και τα καταχωρεί αμέσως.</p>' +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:0 0 6px;">Ή απαντήστε σε αυτό το email γράφοντας δίπλα σε κάθε γραμμή:</p>' +
    '<pre style="font:13px Arial,Helvetica,sans-serif;background:#f7f3f8;border-radius:8px;padding:10px 12px;margin:0 0 16px;white-space:pre-wrap;">' + esc_(missingTemplate_(need)) + '</pre>' +
    '<p style="font-size:14px;margin:0;">Με αδελφικούς χαιρετισμούς,<br><strong>' + esc_(CONFIG.SIGNATURE_NAME) + '</strong><br><span style="color:#5e5265;font-size:13px;">' + esc_(CONFIG.SIGNATURE_ROLE) + '</span></p>' +
    '</td></tr></table></td></tr></table>';
  const text = 'Αγαπητέ Αδελφέ ' + name + ',\n\n' + missingIntro_(r, need) + '\n' + need.map(k => '- ' + MISSING_LABEL[k]).join('\n') + '\n\n' +
    'ΣΥΜΠΛΗΡΩΣΗ (ένα λεπτό, καταχωρείται αμέσως):\n' + form + '\n\n' +
    'Ή απαντήστε σε αυτό το email γράφοντας δίπλα σε κάθε γραμμή:\n\n' + missingTemplate_(need) + '\n\n' +
    'Με αδελφικούς χαιρετισμούς,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE + '\n';
  return { html, text };
}
function sendMissing_(to, r, need) {
  const m = buildMissingEmail_(r, need);
  // Ο κωδικός στο θέμα: όταν το μέλος απαντήσει, η απάντηση ταιριάζει αυτόματα με τη γραμμή του.
  GmailApp.sendEmail(to, (r._test ? 'ΔΟΚΙΜΗ · ' : '') + MISSING_SUBJECT + ' · [' + String(r.id).trim() + ']', m.text,
    { htmlBody: m.html, name: CONFIG.SENDER_NAME });
}
function updateMissingColumn() {
  const { sh, col, list } = rows_();
  const n = refreshMissing_(sh, col, list);
  const acc = list.filter(r => r.status === S.ACC);
  const by = MISSING_KEYS.map(k => MISSING_SHORT[k] + ': ' + acc.filter(r => missing_(r).indexOf(k) >= 0).length).join('\n');
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 9 Λείπουν στοιχεία', 'Ενημερώθηκε η στήλη «' + MISSING_COL + '».\n\nΑποδέχτηκαν: ' + acc.length +
    '\nΜε πλήρη στοιχεία: ' + (acc.length - n) + '\nΜε κενά: ' + n + '\n\nΣτη στήλη «' + WAMISS_COL + '» πατήστε τον πράσινο σύνδεσμο κάθε γραμμής: ανοίγει το WhatsApp με έτοιμο το κείμενο, πατάτε Αποστολή.' +
    (list.fixedDob ? '\nΔιορθώθηκε η μορφή ημερομηνίας γέννησης σε ' + list.fixedDob + ' γραμμές (ΗΗ/ΜΜ/ΕΕΕΕ).' : '') + '\n\nΑνά πεδίο:\n' + by, SpreadsheetApp.getUi().ButtonSet.OK);
}
function sendMissingTestToMe() {
  if (needWebApp_()) return;
  const { sh, col, list } = rows_();
  refreshMissing_(sh, col, list);
  const todo = needMissing_(list, true);
  const base = todo[0] || list.find(x => x.status === S.ACC) || list[0];
  const r = Object.assign({}, base, { _test: true });
  const need = missing_(r).length ? missing_(r) : MISSING_KEYS.slice();
  sendMissing_(me_(), r, need);
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 9Β Δοκιμαστικό', 'Στάλθηκε στο ' + me_() + ' το email που θα λάβει ο ' + r.name + ', με ' + (need.length > 1 ? 'τα πεδία' : 'το πεδίο') +
    ': ' + need.map(k => MISSING_SHORT[k]).join(', ') + '.\n\nΠατήστε «ΣΥΜΠΛΗΡΩΣΗ»: η δοκιμή γράφεται στην καρτέλα «Δοκιμές», όχι στη γραμμή του μέλους.\n\n' +
    'Μέλη με κενά που θα λάβουν το ΚΟΥΜΠΙ 9Γ: ' + todo.length + '. Τα μέλη ΔΕΝ έλαβαν τίποτα.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function sendMissingRequests() { sendMissingTo_(null); }
function sendMissingSelected() {
  const rows = {};
  (SpreadsheetApp.getActiveSheet().getActiveRangeList() || { getRanges: () => [] }).getRanges().forEach(g => {
    for (let i = g.getRow(); i < g.getRow() + g.getNumRows(); i++) rows[i] = 1;
  });
  if (SpreadsheetApp.getActiveSheet().getName() !== CONFIG.SHEET || !Object.keys(rows).length) {
    SpreadsheetApp.getUi().alert('Επιλέξτε πρώτα στην καρτέλα «' + CONFIG.SHEET + '» τις γραμμές των μελών (κλικ στους αριθμούς των γραμμών, με Ctrl για πολλές).');
    return;
  }
  sendMissingTo_(rows);
}
function sendMissingTo_(onlyRows) {
  const ui = SpreadsheetApp.getUi();
  if (needWebApp_()) return;
  const { sh, col, list } = rows_();
  refreshMissing_(sh, col, list);
  const todo = needMissing_(list, !!onlyRows).filter(r => !onlyRows || onlyRows[r._row]);
  if (!todo.length) {
    ui.alert(onlyRows ? 'Στις επιλεγμένες γραμμές δεν υπάρχει μέλος με «Αποδέχτηκε», email και κενά στοιχεία.' :
      'Κανένα μέλος για αποστολή: όσοι αποδέχτηκαν έχουν πλήρη στοιχεία ή έλαβαν ήδη σήμερα το email.'); return;
  }
  const n = Math.min(todo.length, CONFIG.MAX_PER_RUN, Math.max(0, MailApp.getRemainingDailyQuota() - 2));
  if (n === 0) { ui.alert('Το σημερινό όριο αποστολών του Gmail εξαντλήθηκε. Δοκιμάστε ξανά αύριο.'); return; }
  const preview = todo.slice(0, 12).map(r => '• ' + String(r.name).trim() + ': ' + missing_(r).map(k => MISSING_SHORT[k]).join(', ')).join('\n') +
    (todo.length > 12 ? '\n… και ' + (todo.length - 12) + ' ακόμη' : '');
  const ok = ui.alert('ΚΟΥΜΠΙ 9 Email «Λείπουν στοιχεία»', 'Θα σταλεί email σε ' + n + ' μέλη' + (todo.length > n ? ' (από ' + todo.length + '· τα υπόλοιπα αύριο)' : '') +
    ', στο καθένα μόνο με τα πεδία που του λείπουν:\n\n' + preview + '\n\nΣυνέχεια;', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const stamp = MISSING_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  let sent = 0, failed = 0;
  for (const r of todo.slice(0, n)) {
    try { sendMissing_(String(r.email).trim(), r, missing_(r)); sent++;
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), stamp].filter(Boolean).join(' · '));
      setLastMail_(sh, col, r, stamp.slice(MISSING_NOTE.length + 1));
    } catch (e) {
      set_(sh, col, r, 'notes', [String(r.notes || '').trim(), MISSING_NOTE + ': σφάλμα ' + (e.message || e)].filter(Boolean).join(' · '));
      failed++;
    }
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG.PAUSE_MS);
  }
  ensureHourlyCheck_();
  ui.alert('Ολοκληρώθηκε', 'Στάλθηκαν ' + sent + ' email.' + (failed ? '\nΑπέτυχαν ' + failed + ' (δείτε τη στήλη Σημειώσεις).' : '') +
    '\n\nΌ,τι συμπληρώνουν (φόρμα ή απάντηση στο email) γράφεται αυτόματα στη γραμμή τους και η στήλη «' + MISSING_COL + '» ενημερώνεται μόνη της.' +
    '\nΓια WhatsApp: ΚΟΥΜΠΙ 8 → ομάδα «Λείπουν στοιχεία (ΚΟΥΜΠΙ 9)».', ui.ButtonSet.OK);
}
/** Απαντήσεις στα email ΚΟΥΜΠΙ 7 και ΚΟΥΜΠΙ 9: συμπληρώνει μόνο τα πεδία που έλειπαν.
 *  ΕΚΔΟΣΗ 18 (καλύτερος έλεγχος): βρίσκει το email όχι μόνο από το θέμα αλλά και από το ΠΕΡΙΕΧΟΜΕΝΟ
 *  («Οδός και αριθμός», «Ημερομηνία γέννησης», «Σεβάσμιος» …), ό,τι θέμα κι αν έχει (π.χ. «Re: …», προώθηση, νέο email).
 *  Το μέλος αναγνωρίζεται από: [κωδικό] στο θέμα · «Κωδικός: …» ή [κωδικό] στο κείμενο · διεύθυνση αποστολέα (χωρίς κεφαλαία/μικρά).
 *  Ένα προβληματικό email δεν σταματά πια τον έλεγχο των υπολοίπων. */
const DETAILS_QUERY = '{subject:"' + MISSING_NOTE + '" subject:"Στοιχεία Ιδρυτικού Μέλους" "Οδός και αριθμός" "Ημερομηνία γέννησης" "Σεβάσμιος στη Στοά" "Πρώτος Άρχων"}';
function memberOf_(m, byId, byEmail) {
  const subj = String(m.getSubject() || ''), body = String(m.getPlainBody() || '');
  const ids = [(subj.match(/\[([a-z]+-\d+)\]/i) || [])[1], (body.match(/Κωδικός:\s*([a-z]+-\d+)/i) || [])[1], (body.match(/\[([a-z]+-\d+)\]/i) || [])[1]];
  for (const id of ids) if (id && byId[id.trim().toLowerCase()]) return byId[id.trim().toLowerCase()];
  const addrs = (String(m.getFrom() || '') + ' ' + String(m.getReplyTo ? m.getReplyTo() || '' : '')).match(/[^\s<>"',;]+@[^\s<>"',;]+/g) || [];
  for (const a of addrs) { const r = byEmail[a.toLowerCase()]; if (r) return r; }
  return null;
}
function checkMissingReplies_(sh, col, list, days, mine) {
  const byId = {}, byEmail = {};
  list.forEach(r => { byId[String(r.id).trim().toLowerCase()] = r; const e = String(r.email || '').trim().toLowerCase(); if (e) byEmail[e] = r; });
  let changed = 0;
  const done = {};
  const threads = [];
  const full = days > 3;
  // Αυτόματος έλεγχος (κάθε 30'): μόνο νήματα με νέο μήνυμα μετά τον προηγούμενο έλεγχο (−2 ώρες περιθώριο), για να μην εξαντλείται το όριο του Gmail.
  const props = PropertiesService.getScriptProperties(), now = Date.now();
  const since = full ? 0 : (+props.getProperty('MISSING_SCAN_AT') || 0) - 2 * 3600 * 1000;
  (full ? [0, 100] : [0]).forEach(start => { try { GmailApp.search(DETAILS_QUERY + ' newer_than:' + days + 'd', start, full ? 100 : 50).forEach(th => threads.push(th)); } catch (e) {} });
  threads.forEach(th => {
    if (done[th.getId()]) return;
    done[th.getId()] = 1;
    try { if (since > 0 && th.getLastMessageDate().getTime() < since) return; } catch (e) {}
    let msgs = [];
    try { msgs = th.getMessages(); } catch (e) { return; }
    msgs.forEach(m => {
      try {
        if (norm_(m.getFrom()).indexOf(mine) >= 0) return;
        const r = memberOf_(m, byId, byEmail);
        if (!r || r.status !== S.ACC) return;
        const need = missing_(r);
        if (!need.length) return;
        const raw = cleanBody_(m.getPlainBody());
        let f = Object.assign(fields_(freshText_(raw)), personal_(freshText_(raw)));
        if (!need.some(k => f[k])) {   // έγραψε μέσα στο παραθεμένο κείμενο του email
          const unq = raw.split(/\r?\n/).map(l => l.replace(/^\s*(>\s*)+/, '')).join('\n');
          f = Object.assign(fields_(unq), personal_(unq));
        }
        if (f.dob) f.dob = normDob_(f.dob) || '';
        const got = need.filter(k => !blank_(f[k]) && (k === 'postcode' ? okPostcode_(f[k]) : true));
        if (!got.length) return;
        got.forEach(k => {
          if (PERSONAL[k]) sh.getRange(r._row, col[k] + 1).setNumberFormat('@');   // 10/10/1982 και Τ.Κ. ως κείμενο
          set_(sh, col, r, k, f[k]);
        });
        set_(sh, col, r, 'notes', [String(r.notes || '').trim(), 'Στοιχεία από email ' +
          Utilities.formatDate(m.getDate(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ' (' + got.map(k => MISSING_SHORT[k]).join(', ') + ')'].filter(Boolean).join(' · '));
        changed++;
        try { notify_(r, rowFields_(r), 'Συμπλήρωση στοιχείων (email)'); } catch (e) {}
      } catch (e) { /* ένα προβληματικό email δεν σταματά τον έλεγχο */ }
    });
  });
  props.setProperty('MISSING_SCAN_AT', String(now));
  return changed;
}
function rowFields_(r) { const pair = k => String(r[k] || '').split(' · '); return { lodge: pair('lodge'), chapter: pair('chapter') }; }
function rowPersonal_(r) {
  const p = {};
  Object.keys(PERSONAL).forEach(k => { const v = r[k] instanceof Date ? Utilities.formatDate(r[k], Session.getScriptTimeZone(), 'dd/MM/yyyy') : String(r[k] || '').trim(); if (v) p[k] = v; });
  return p;
}
/** Φόρμα σε λειτουργία ΚΟΥΜΠΙ 9 (m=2): δέχεται και γράφει μόνο τα πεδία που λείπουν. */
function saveMissing_(d, clean, okYear) {
  const { sh, col, list } = rows_();
  ensureFieldCols_(sh, col);
  const id = clean(d.id);
  const r = list.find(x => String(x.id).trim() === id);
  if (!id || !r || clean(d.t) !== token_(id)) return { ok: false, error: 'link' };
  const asked = String(d.need || '').split(',').map(s => s.trim()).filter(k => MISSING_KEYS.indexOf(k) >= 0);
  const need = d.x ? (asked.length ? asked : MISSING_KEYS.slice()) : missing_(r);
  if (!need.length) return { ok: true, already: true, name: String(r.name), conclave: conclaveLabel_(r.conclave) };
  const v = {}, bad = [];
  need.forEach(k => {
    if (FIELDS[k]) {
      const a = [clean(d[k + '_name']), clean(d[k + '_year'])];
      if (!a[0] || !okYear(a[1])) bad.push(k); else v[k] = a.join(' · ');
    } else {
      const x = clean(d[k]);
      if (!x || (k === 'dob' && !okDob_(x)) || (k === 'postcode' && !okPostcode_(x))) bad.push(k); else v[k] = k === 'dob' ? normDob_(x) : x;
    }
  });
  if (bad.length) return { ok: false, error: 'missing', fields: bad };
  if (d.x) {
    logTest_('Φόρμα ΚΟΥΜΠΙ 9', r.name, conclaveLabel_(r.conclave), v.lodge || '', v.chapter || '', '',
      personalText_(v));
    return { ok: true, test: true, name: String(r.name), conclave: conclaveLabel_(r.conclave) };
  }
  Object.keys(v).forEach(k => set_(sh, col, r, k, v[k]));
  set_(sh, col, r, 'notes', [String(r.notes || '').trim(), 'Συμπλήρωση από φόρμα ' +
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ' (' + Object.keys(v).map(k => MISSING_SHORT[k]).join(', ') + ')'].join(' · '));
  SpreadsheetApp.flush();
  try { refreshMissing_(sh, col, list); } catch (e) {}
  try { confirm_(r, rowFields_(r), rowPersonal_(r)); } catch (e) {}
  try { notify_(r, rowFields_(r), 'Συμπλήρωση στοιχείων (φόρμα)'); } catch (e) {}
  return { ok: true, name: String(r.name), conclave: conclaveLabel_(r.conclave), left: missing_(r) };
}

/* ΚΟΥΜΠΙ 10Α Μητρώο: προσθήκη νέων μελών και επεξεργασία, από τη σελίδα «Μητρώο μελών» της Γραμματείας στο site (#registry).
 * Η έξυπνη αναζήτηση διαβάζει τον ΙΔΙΩΤΙΚΟ κατάλογο ενεργών Διδασκάλων (ξεχωριστό Google Sheet, μόνο για τον ιδιοκτήτη)
 * και συμπληρώνει μόνη της κινητό, email και Στοά. Ο κατάλογος δεν βρίσκεται ποτέ στο site ούτε στο φύλλο «Προσκλήσεις».
 * Κάθε κλήση από το site χρειάζεται τον κωδικό διαχείρισης (μενού ΚΟΥΜΠΙ 10Α), που φυλάσσεται μόνο στο script. */
const DIRECTORY_ID = '1UpOSq5plg6mgXSHHmPKh5ml9d2kkyxiHMCzflxYXCSE';   // «Region Hellas – Κατάλογος μελών (ιδιωτικό)»
const REGISTRY_PAGE = CONFIG.SITE + '#registry';
// Επαρχία του καταλόγου → προτεινόμενο Conclave (μπορεί να αλλάξει στη φόρμα).
const PROVINCE_CONCLAVE = [[/ΑΘΗΝ/, 'dionysius'], [/ΠΕΙΡΑ/, 'haven'], [/ΙΟΝΙ/, 'jason'], [/ΚΕΝΤΡΙΚ|ΒΟΡΕΙ/, 'via']];
const EDIT_KEYS = ['name', 'conclave', 'email', 'phone', 'status', 'lodge', 'chapter', 'dob', 'street', 'city', 'postcode', 'notes'];

function setAdminKey() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('ΚΟΥΜΠΙ 10Α Κωδικός διαχείρισης μητρώου',
    'Ορίστε έναν κωδικό (τουλάχιστον 6 χαρακτήρες). Θα τον ζητά η σελίδα «Μητρώο μελών» του site για αναζήτηση στον κατάλογο,\nπροσθήκη και επεξεργασία μελών. Φυλάσσεται μόνο στο script, όχι στο site.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const k = r.getResponseText().trim();
  if (k.length < 6) { ui.alert('Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.'); return; }
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', k);
  ui.alert('ΚΟΥΜΠΙ 10Α Μητρώο', 'Ο κωδικός αποθηκεύτηκε.\n\nΣελίδα: ' + REGISTRY_PAGE + '\n(πρώτα ο κωδικός 1966 της σελίδας και μετά αυτός ο κωδικός διαχείρισης).\n\n' +
    'Θυμηθείτε: μετά από αλλαγή του κώδικα χρειάζεται Ανάπτυξη → Διαχείριση αναπτύξεων → ✏ → Νέα έκδοση.', ui.ButtonSet.OK);
}
function showDirectoryLink() {
  SpreadsheetApp.getUi().alert('ΚΟΥΜΠΙ 10Β Κατάλογος μελών (ιδιωτικό)', 'https://docs.google.com/spreadsheets/d/' + DIRECTORY_ID + '/edit\n\n' +
    'Μόνο εσείς έχετε πρόσβαση. Για νέα έκδοση του καταλόγου, αντικαταστήστε τις γραμμές με τις ίδιες στήλες:\n' +
    'Α/Α · Όνομα · Επώνυμο · Κινητό · Email · 1η (κύρια) Στοά · Αριθμός Στοάς · Επαρχία\n\nΣελίδα μητρώου στο site: ' + REGISTRY_PAGE,
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/** Κλήσεις της σελίδας «Μητρώο μελών»: { action:'admin', key, op:'check'|'search'|'list'|'save', … } */
function admin_(d) {
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache();
  const fails = +(cache.get('adm_fail') || 0);
  if (fails >= 10) return { ok: false, error: 'locked' };
  const k = props.getProperty('ADMIN_KEY');
  if (!k) return { ok: false, error: 'nokey' };
  if (String(d.key || '') !== k) { cache.put('adm_fail', String(fails + 1), 900); return { ok: false, error: 'key' }; }
  if (d.op === 'check') return { ok: true };
  if (d.op === 'search') return { ok: true, results: dirSearch_(String(d.q || ''), rows_().list) };
  if (d.op === 'list') {
    // ΕΚΔΟΣΗ 10: «home_lodge» = η Στοά του μέλους από τον ιδιωτικό κατάλογο (για τον πίνακα όλων των προσκεκλημένων).
    let home = () => ''; try { home = dirLodge_(); } catch (e) {}
    return { ok: true, members: rows_().list.map(r => Object.assign(memberOut_(r), { home_lodge: home(r) })), conclaves: conclaveList_(), statuses: statusList_() };
  }
  if (d.op === 'save') return saveMember_(d.member || {});
  if (d.op === 'missmail') return missMail_(String(d.id || ''));   // ΕΚΔΟΣΗ 22
  if (d.op === 'wamark') return waMark_(String(d.id || ''));
  if (d.op === 'delete') return deleteMember_(String(d.id || ''), String(d.name || ''));   // ΕΚΔΟΣΗ 23
  return { ok: false, error: 'op' };
}
/* ΕΚΔΟΣΗ 23: οριστική διαγραφή μέλους (σβήνεται όλη η γραμμή του από την καρτέλα «Μέλη»).
 *  Το site στέλνει και το ονοματεπώνυμο· διαγράφεται μόνο αν ταιριάζει με τη γραμμή του id (προστασία από λάθος γραμμή). */
function deleteMember_(id, name) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const { sh, list } = rows_();
    const r = list.find(x => String(x.id).trim() === id.trim());
    if (!id || !r) return { ok: false, error: 'notfound' };
    if (foldKey_(r.name) !== foldKey_(name)) return { ok: false, error: 'mismatch' };
    sh.deleteRow(r._row);
    SpreadsheetApp.flush();
    try { updatePublicSheet_(rows_().list); } catch (e) {}
    return { ok: true, id: id, name: String(r.name).trim() };
  } finally { lock.releaseLock(); }
}
/* ΕΚΔΟΣΗ 22: από το site (καρτέλα μέλους με «λείπουν στοιχεία»).
 *  missmail: στέλνει στο μέλος το ειδικό email «Συμπλήρωση στοιχείων» (μόνο τα πεδία που λείπουν), όπως το ΚΟΥΜΠΙ 9Δ.
 *  wamark: γράφει «WhatsApp ηη/μμ ωω:λλ» στις Σημειώσεις όταν πατηθεί το WhatsApp. */
function missMail_(id) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const { sh, col, list } = rows_();
    const r = list.find(x => String(x.id).trim() === id);
    if (!r) return { ok: false, error: 'notfound' };
    if (r.status !== S.ACC) return { ok: false, error: 'notacc' };
    const need = missing_(r);
    if (!need.length) return { ok: false, error: 'complete' };
    const to = String(r.email || '').trim();
    if (!to) return { ok: false, error: 'noemail' };
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'quota' };
    sendMissing_(to, r, need);
    const when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'), stamp = MISSING_NOTE + ' ' + when;
    set_(sh, col, r, 'notes', [String(r.notes || '').trim(), stamp].filter(Boolean).join(' · '));
    setLastMail_(sh, col, r, when);
    try { ensureHourlyCheck_(); } catch (e) {}
    return { ok: true, to: to, need: need.map(k => MISSING_SHORT[k]), member: memberOut_(r) };
  } finally { lock.releaseLock(); }
}
function waMark_(id) {
  const { sh, col, list } = rows_();
  const r = list.find(x => String(x.id).trim() === id);
  if (!r) return { ok: false, error: 'notfound' };
  set_(sh, col, r, 'notes', [String(r.notes || '').trim(), WA_NOTE + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM HH:mm')].filter(Boolean).join(' · '));
  return { ok: true, member: memberOut_(r) };
}
function conclaveList_() { return Object.keys(CONCLAVES).map(k => ({ key: k, label: conclaveLabel_(k) })); }
function statusList_() { return ['', S.READY, S.SENT, S.ACC, S.DEC, S.CHECK, S.FIX, S.ERR]; }
function fmtCell_(v, withTime) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy');
  return String(v == null ? '' : v).trim();
}
function memberOut_(r) {
  const o = { id: String(r.id).trim(), conclaveKey: conclaveKey_(r.conclave), sent_at: fmtCell_(r.sent_at, true), reply_at: fmtCell_(r.reply_at, true),
    missing: r.status === S.ACC ? missing_(r).map(k => MISSING_SHORT[k]).join(', ') : '',
    confirmed: fmtCell_(r.fullConf, true),   // ΕΚΔΟΣΗ 19: πότε στάλθηκε η επιβεβαίωση πλήρων στοιχείων (ΚΟΥΜΠΙ 13)
    wa_missing: r.status === S.ACC && missing_(r).length ? waMissUrl_(r) : '' };   // ΕΚΔΟΣΗ 20: WhatsApp με το ειδικό κείμενο
  EDIT_KEYS.forEach(k => o[k] = fmtCell_(r[k]));
  if (Object.prototype.hasOwnProperty.call(r, 'office')) o.office = fmtCell_(r.office);
  return o;
}
function foldKey_(s) { return norm_(s).replace(/Σ|ς/g, 'Σ').replace(/\s+/g, ' ').trim(); }
function digits_(s) { return String(s || '').replace(/\D/g, ''); }
function phoneFmt_(p) {
  const d = waNumber_(p);
  if (!d) return String(p || '').trim();
  return d.indexOf('30') === 0 && d.length === 12 ? '+30 ' + d.slice(2) : '+' + d;
}
function directory_() {
  const c = CacheService.getScriptCache(), hit = c.get('dir_v1');
  if (hit) return JSON.parse(hit);
  const v = SpreadsheetApp.openById(DIRECTORY_ID).getSheets()[0].getDataRange().getValues();
  const h = v[0].map(x => foldKey_(x));
  const at = name => h.findIndex(x => x.indexOf(foldKey_(name)) >= 0);
  const i = { first: at('Όνομα'), last: at('Επώνυμο'), phone: at('Κινητό'), email: at('Email'), lodge: at('Στοά'), no: at('Αριθμός'), prov: at('Επαρχία') };
  const out = v.slice(1).map(r => {
    const g = k => i[k] >= 0 ? String(r[i[k]] == null ? '' : r[i[k]]).trim() : '';
    return [g('last'), g('first'), g('phone'), g('email'), g('lodge'), g('no'), g('prov')];
  }).filter(r => r[0] || r[1]);
  try { c.put('dir_v1', JSON.stringify(out), 600); } catch (e) {}   // >100KB δεν χωρά στην cache: απλώς διαβάζεται κάθε φορά
  return out;
}
/** Βρίσκει τη Στοά ενός μέλους στον ιδιωτικό κατάλογο: με email, μετά κινητό, μετά ονοματεπώνυμο. */
function dirLodge_() {
  const byE = {}, byP = {}, byN = {};
  directory_().forEach(d => {
    const lodge = d[4] ? d[4] + (d[5] ? ' αρ. ' + d[5] : '') : '';
    if (!lodge) return;
    const e = String(d[3] || '').trim().toLowerCase(); if (e && !byE[e]) byE[e] = lodge;
    const p = digits_(d[2]).slice(-10); if (p.length === 10 && !byP[p]) byP[p] = lodge;
    [d[0] + ' ' + d[1], d[1] + ' ' + d[0]].forEach(n => { const k = foldKey_(n); if (k && !byN[k]) byN[k] = lodge; });
  });
  return r => byE[String(r.email || '').trim().toLowerCase()] || byP[digits_(r.phone).slice(-10)] || byN[foldKey_(r.name)] || '';
}
/** Έξυπνη αναζήτηση: κάθε λέξη πρέπει να ταιριάζει σε επώνυμο, όνομα, email, κινητό ή Στοά (χωρίς τόνους/πεζά). */
function dirSearch_(q, list) {
  const words = foldKey_(q).split(' ').filter(Boolean);
  if (!words.length || q.trim().length < 2) return [];
  const byEmail = {}, byPhone = {}, byName = {};
  list.forEach(r => {
    const e = String(r.email || '').trim().toLowerCase(); if (e) byEmail[e] = r;
    const p = digits_(r.phone).slice(-10); if (p.length === 10) byPhone[p] = r;
    byName[foldKey_(r.name)] = r;
  });
  const hits = [];
  directory_().forEach(d => {
    const name = foldKey_(d[0] + ' ' + d[1]), hay = name + ' ' + foldKey_(d[3]) + ' ' + foldKey_(d[4] + ' ' + d[5]) + ' ' + digits_(d[2]);
    if (!words.every(w => hay.indexOf(w) >= 0)) return;
    const full = (d[0] + ' ' + d[1]).trim();
    const lodge = d[4] ? d[4] + (d[5] ? ' αρ. ' + d[5] : '') : '';
    const pc = PROVINCE_CONCLAVE.find(x => x[0].test(foldKey_(d[6])));
    const existing = byEmail[d[3].toLowerCase()] || (digits_(d[2]).length >= 10 && byPhone[digits_(d[2]).slice(-10)]) || byName[foldKey_(full)];
    hits.push({ name: foldKey_(full), display: full, phone: phoneFmt_(d[2]), email: d[3], lodge: lodge, province: d[6],
      conclave: pc ? pc[1] : '', existing: existing ? String(existing.id).trim() : '',
      score: (name.indexOf(words[0]) === 0 ? 0 : 1) });
  });
  hits.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, 'el'));
  return hits.slice(0, 20);
}
/** Νέο μέλος (χωρίς id) ή αλλαγή υπάρχοντος (με id). Γράφει μόνο στην καρτέλα «Μέλη». */
function saveMember_(m) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const { sh, col, list } = rows_();
    ensureFieldCols_(sh, col);
    const clean = v => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    const v = {}; EDIT_KEYS.forEach(k => { if (m[k] != null) v[k] = clean(m[k]); });
    if ('name' in v) v.name = foldKey_(v.name);
    if ('email' in v) v.email = v.email.toLowerCase();
    if ('phone' in v && v.phone) v.phone = phoneFmt_(v.phone);
    if ('conclave' in v) { if (!CONCLAVES[conclaveKey_(v.conclave)]) return { ok: false, error: 'conclave' }; v.conclave = conclaveLabel_(conclaveKey_(v.conclave)); }
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return { ok: false, error: 'email' };
    if (v.dob) { const nd = normDob_(v.dob); if (!nd) return { ok: false, error: 'dob' }; v.dob = nd; }
    if ('status' in v && statusList_().indexOf(v.status) < 0) return { ok: false, error: 'status' };
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
    let r, created = false;
    if (m.id) {
      r = list.find(x => String(x.id).trim() === String(m.id).trim());
      if (!r) return { ok: false, error: 'notfound' };
      if ('name' in v && !v.name) return { ok: false, error: 'name' };
      const changed = EDIT_KEYS.filter(k => k in v && k !== 'notes' && fmtCell_(r[k]) !== v[k] && col[k] != null);
      changed.forEach(k => set_(sh, col, r, k, v[k]));
      const notes = 'notes' in v ? v.notes : fmtCell_(r.notes);
      set_(sh, col, r, 'notes', changed.length ? [notes, 'Μητρώο: αλλαγή ' + stamp + ' (' + changed.map(k => FIELD_TITLE_[k] || k).join(', ') + ')'].filter(Boolean).join(' · ') : notes);
    } else {
      if (!v.name) return { ok: false, error: 'name' };
      if (!v.conclave) return { ok: false, error: 'conclave' };
      const dup = list.find(x => (v.email && String(x.email || '').trim().toLowerCase() === v.email) || foldKey_(x.name) === v.name);
      if (dup && !m.force) return { ok: false, error: 'duplicate', id: String(dup.id).trim(), name: String(dup.name) };
      const key = conclaveKey_(v.conclave);
      const max = list.reduce((n, x) => { const mm = String(x.id).match(new RegExp('^' + key + '-(\\d+)$')); return mm ? Math.max(n, +mm[1]) : n; }, 0);
      const row = new Array(sh.getLastColumn()).fill('');
      row[col.id] = key + '-' + (max + 1);
      sh.appendRow(row);
      r = { _row: sh.getLastRow(), id: row[col.id] };
      if (!('status' in v)) v.status = v.email ? S.READY : '';
      EDIT_KEYS.filter(k => k in v && k !== 'notes' && col[k] != null).forEach(k => set_(sh, col, r, k, v[k]));
      set_(sh, col, r, 'notes', [v.notes, 'Μητρώο: νέο μέλος ' + stamp].filter(Boolean).join(' · '));
      if (col.dob != null) sh.getRange(r._row, col.dob + 1).setNumberFormat('@');
      if (col.postcode != null) sh.getRange(r._row, col.postcode + 1).setNumberFormat('@');
      list.push(r); created = true;
    }
    SpreadsheetApp.flush();
    try { refreshMissing_(sh, col, rows_().list); } catch (e) {}
    try { updatePublicSheet_(rows_().list); } catch (e) {}
    const fresh = rows_().list.find(x => String(x.id).trim() === String(r.id).trim());
    return { ok: true, created: created, member: memberOut_(fresh || r) };
  } finally { lock.releaseLock(); }
}
const FIELD_TITLE_ = { name: 'Όνομα', conclave: 'Conclave', email: 'Email', phone: 'Κινητό', status: 'Κατάσταση', lodge: 'Στοά', chapter: 'Περιστύλιο',
  dob: 'Ημ. γέννησης', street: 'Οδός', city: 'Πόλη', postcode: 'Τ.Κ.' };

/* ΚΟΥΜΠΙ 3 replies */
function norm_(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(); }
function freshText_(body) {
  const out = [];
  for (const line of String(body).split(/\r?\n/)) {
    if (/^\s*>/.test(line)) break;
    if (/^\s*(On .* wrote:|Στις .* έγραψε|-----Original Message-----|From:|Από:)/i.test(line)) break;
    out.push(line);
  }
  return out.join('\n');
}
/**
 * ΕΚΔΟΣΗ 7: καθαρίζει το κείμενο του email πριν διαβαστούν τα πεδία.
 * Βγάζει τους συνδέσμους που προσθέτει το Gmail (π.χ. χάρτες στη διεύθυνση) και, όταν όλο το κείμενο
 * έρθει σε μία γραμμή, ξαναβάζει αλλαγή γραμμής πριν από κάθε πεδίο. Οι παραθεμένες γραμμές («>») μένουν ως έχουν.
 */
const BODY_LABELS_ = ['Όνομα και αριθμός:', 'Έτος:', 'Ημερομηνία γέννησης:', 'Οδός και αριθμός:', 'Πόλη:', 'Τ.Κ.:', 'Conclave:', 'Κωδικός:', 'Ήμουν Σεβάσμιος', 'Διετέλεσα', 'Όνομα:'];
function cleanBody_(raw) {
  const re = new RegExp('\\s*(' + BODY_LABELS_.map(x => x.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')).join('|') + ')', 'g');
  return String(raw || '').split(/\r?\n/).map(l => {
    if (/^\s*>/.test(l)) return l;
    l = l.replace(/\[([^\]]*)\]\(https?:[^)]*\)/g, '$1').replace(/<https?:[^>]*>/g, '').replace(/ /g, ' ');
    return l.replace(re, (m, lab, off) => (off === 0 ? '' : '\n') + lab);
  }).join('\n');
}
/** Από 08/12/2026, ένα νέο email με στοιχεία αντικαθιστά τα παλιά στοιχεία της γραμμής (μία φορά ανά μήνυμα). */
const OVERWRITE_FROM = new Date(2026, 11, 8);

/* ---------- ΕΚΔΟΣΗ 8: email που δεν είναι σαφές → σύνδεσμος για να το διαβάσετε ---------- */
const CHECK_COL = 'Email για έλεγχο';        // στήλη στην καρτέλα «Μέλη»: σύνδεσμος στο τελευταίο ασαφές email του μέλους
const REVIEW_SHEET = 'Email για έλεγχο';     // καρτέλα με όλα τα ασαφή email για το Pilgrim (και από άγνωστους αποστολείς)
// Λέξεις που δείχνουν ότι ένα email αφορά το Pilgrim, όταν δεν είναι απάντηση στην πρόσκληση.
const REVIEW_QUERY = '(pilgrim OR preceptors OR conclave OR ιδρυτικό OR ιδρυτικού OR ιδρυτικου OR "ιδρυτικό μέλος" OR "region hellas")' +
  ' -from:noreply -from:no-reply -from:notifications@github.com';
/** Σύνδεσμος που ανοίγει το μήνυμα στο Gmail του λογαριασμού που τρέχει το script. */
function mailLink_(msgId) { return 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(me_()) + '#all/' + msgId; }
function fmtWhen_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'); }
/** Γράφει στη στήλη «Email για έλεγχο» του μέλους σύνδεσμο προς το email. Επιστρέφει false αν υπήρχε ήδη ο ίδιος σύνδεσμος. */
function setMailLink_(sh, col, r, msgId, when) {
  if (col.checkLink == null) {
    const c = sh.getLastColumn() + 1;
    sh.getRange(1, c).setValue(CHECK_COL).setFontWeight('bold').setFontColor('#b26a00');
    col.checkLink = c - 1;
  }
  const cell = sh.getRange(r._row, col.checkLink + 1);
  if (String(cell.getFormula()).indexOf(msgId) >= 0) return false;
  cell.setFormula('=HYPERLINK("' + mailLink_(msgId) + '","📧 Άνοιγμα email ' + fmtWhen_(when) + '")');
  return true;
}
/** Καρτέλα «Email για έλεγχο»: μία γραμμή ανά ασαφές email, με σύνδεσμο. Η στήλη «Τι έγινε» είναι για εσάς. */
function reviewSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(REVIEW_SHEET);
  if (!sh) {
    sh = ss.insertSheet(REVIEW_SHEET);
    sh.getRange(1, 1, 1, 8).setValues([['Ημ/νία', 'Κωδικός', 'Μέλος', 'Από', 'Θέμα', 'Απόσπασμα', 'Σύνδεσμος', 'Τι έγινε']])
      .setFontWeight('bold').setBackground('#fff3e0');
    sh.setFrozenRows(1);
    sh.setColumnWidth(6, 360);
  }
  const ids = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 7, sh.getLastRow() - 1, 1).getFormulas().forEach(f => {
    const m = String(f[0]).match(/#all\/([\w-]+)/); if (m) ids[m[1]] = 1;
  });
  const add = [];
  return {
    add: (m, r) => {
      const id = m.getId();
      if (ids[id]) return false;
      ids[id] = 1;
      const text = freshText_(cleanBody_(m.getPlainBody())).replace(/\s+/g, ' ').trim().slice(0, 300);
      add.push([m.getDate(), r ? String(r.id) : '', r ? String(r.name) : '(άγνωστος αποστολέας)', m.getFrom(), m.getSubject(), text, id]);
      return true;
    },
    save: () => {
      if (!add.length) return 0;
      const start = sh.getLastRow() + 1;
      sh.getRange(start, 1, add.length, 6).setValues(add.map(a => a.slice(0, 6)));
      sh.getRange(start, 1, add.length, 1).setNumberFormat('dd/MM/yyyy HH:mm');
      sh.getRange(start, 7, add.length, 1).setFormulas(add.map(a => ['=HYPERLINK("' + mailLink_(a[6]) + '","📧 Άνοιγμα")']));
      sh.getRange(2, 1, sh.getLastRow() - 1, 8).sort({ column: 1, ascending: false });
      return add.length;
    },
    added: () => add.slice()
  };
}
function seenMail_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('_Email');
  if (!sh) { sh = ss.insertSheet('_Email'); try { sh.hideSheet(); } catch (e) {} sh.getRange(1, 1, 1, 2).setValues([['Μήνυμα', 'Καταχώριση']]); }
  const ids = {}, add = [];
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(v => { if (v[0]) ids[v[0]] = 1; });
  return { has: id => !!ids[id], add: id => { if (id && !ids[id]) { ids[id] = 1; add.push([id, new Date()]); } },
    save: () => { if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 2).setValues(add); } };
}
function classify_(text) {
  // Οι γραμμές των δύο πεδίων δεν μετράνε (π.χ. «Lodge No 12» δεν σημαίνει «όχι»).
  const labels = Object.keys(FIELDS).map(k => norm_(FIELDS[k].key));
  const subs = [norm_(SUB.name), norm_(SUB.year)];
  const t = norm_(text).split('\n').filter(l => !labels.some(x => l.indexOf(x) >= 0) && !subs.some(x => l.trim().indexOf(x) === 0)).join('\n');
  if (/(^|[^A-ZΑ-Ω])(ΟΧΙ|OXI|NO)([^A-ZΑ-Ω]|$)|ΔΕΝ ΑΠΟΔΕΧ|ΔΕΝ ΘΕΛΩ|ΑΡΝΟΥΜΑΙ|ΔΕΝ ΜΠΟΡΩ/.test(t)) return S.DEC;
  if (/(^|[^A-ZΑ-Ω])(ΝΑΙ|NAI|YES)([^A-ZΑ-Ω]|$)|ΑΠΟΔΕΧ|ΘΕΛΩ ΝΑ ΕΙΜΑΙ/.test(t)) return S.ACC;
  return S.CHECK;
}
/** Βρίσκει ό,τι έγραψε το μέλος δίπλα σε κάθε πεδίο (στην ίδια ή στην επόμενη γραμμή). */
/** Τα δύο πεδία στην έτοιμη απάντηση: κάθε πεδίο με «Όνομα και αριθμός:» και «Έτος:» από κάτω. */
function replyFields_() {
  return 'Συμπληρώστε στην απάντησή σας το όνομα, τον αριθμό και το έτος:\n\n' +
    Object.keys(FIELDS).map(k => FIELDS[k].label + ':\n' + SUB.name + ': \n' + SUB.year + ': \n').join('\n');
}
const SUB = { name: 'Όνομα και αριθμός', year: 'Έτος' };

function fields_(text) {
  const lines = String(text || '').split(/\r?\n/);
  const out = {};
  Object.keys(FIELDS).forEach(k => {
    const key = norm_(FIELDS[k].key);
    for (let i = 0; i < lines.length; i++) {
      if (norm_(lines[i]).indexOf(key) < 0) continue;
      const isLabel = l => Object.keys(FIELDS).some(o => norm_(l).indexOf(norm_(FIELDS[o].key)) >= 0);
      const sub = {};
      for (let j = i + 1; j < lines.length && j <= i + 4 && !isLabel(lines[j]); j++) {
        const m = lines[j].match(/^\s*([^:]+):\s*(.*)$/);
        if (!m) continue;
        const name = norm_(m[1]).trim();
        if (name === norm_(SUB.name)) { sub.name = m[2].replace(/_+/g, '').trim(); sub.seen = 1; }
        else if (name === norm_(SUB.year)) { sub.year = m[2].replace(/_+/g, '').trim(); sub.seen = 1; }
      }
      if (!blank_(sub.name) || !blank_(sub.year)) { out[k] = [sub.name, sub.year].filter(x => !blank_(x)).join(' · '); break; }   // ΕΚΔΟΣΗ 19: όχι «·» από κενά πεδία
      if (sub.seen) continue;   // υπάρχουν οι γραμμές «Όνομα και αριθμός / Έτος» αλλά είναι κενές: δεν γράφεται τίποτα
      let v = lines[i].slice(lines[i].indexOf(':') + 1).replace(/_+/g, '').trim();
      if (lines[i].indexOf(':') < 0) v = '';
      if (!v && lines[i + 1] && !Object.keys(FIELDS).some(o => norm_(lines[i + 1]).indexOf(norm_(FIELDS[o].key)) >= 0)) v = lines[i + 1].replace(/_+/g, '').trim();
      if (!blank_(v)) { out[k] = v; break; }
    }
  });
  return out;
}
function label_(name) { return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name); }

/**
 * Ο αυτόματος έλεγχος (κάθε 30 λεπτά) κοιτά μόνο τα νήματα με κίνηση τις τελευταίες 3 ημέρες, ώστε να μένει πολύ κάτω
 * από το ημερήσιο όριο ανάγνωσης του Gmail. Το ΚΟΥΜΠΙ 3 από το μενού (χωρίς e) κάνει πλήρη έλεγχο όλων των νημάτων.
 * Η καρτέλα «Δημόσια» ενημερώνεται πάντα στο τέλος, ακόμη κι αν το Gmail βγάλει σφάλμα.
 */
function checkReplies(e) {
  const full = !(e && e.triggerUid);
  const { sh, col, list } = rows_();
  let error = '';
  try { checkReplies_(sh, col, list, full); } catch (err) { error = String(err && err.message || err); }
  try { checkMissingReplies_(sh, col, list, full ? 120 : 3, norm_(me_())); } catch (err) { error = error || String(err && err.message || err); }
  try { refreshMissing_(sh, col, list); } catch (err) { error = error || String(err && err.message || err); }
  try { updatePublicSheet_(list); } catch (err) { error = error || String(err && err.message || err); }
  logRun_(full ? 'Πλήρης (ΚΟΥΜΠΙ 3)' : 'Αυτόματος', error);
  if (error && full) throw new Error(error);
}
/** Καρτέλα «Έλεγχος»: πότε έτρεξε τελευταία φορά ο έλεγχος και αν βγήκε σφάλμα (μόνο για τη Γραμματεία). */
function logRun_(kind, error) {
  try {
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName('Έλεγχος') || ss.insertSheet('Έλεγχος');
    const now = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm:ss');
    sh.getRange(1, 1, 4, 2).setValues([
      ['Τελευταίος έλεγχος', now], ['Είδος', kind], ['Αποτέλεσμα', error ? 'ΣΦΑΛΜΑ' : 'OK'], ['Μήνυμα', error || '']]);
    if (error) sh.getRange(1, 4, 2, 2).setValues([['Τελευταίο σφάλμα', now], ['Μήνυμα σφάλματος', error]]);
  } catch (err) {}
}
function checkReplies_(sh, col, list, full) {
  ensureFieldCols_(sh, col);   // οι στήλες Στοά / Περιστύλιο πρέπει να υπάρχουν για να γραφτούν τα στοιχεία από τα email
  const mine = norm_(me_());
  const byId = {}; list.forEach(r => byId[String(r.id).trim()] = r);
  const accepted = label_(CONFIG.LABEL_ACCEPTED), check = label_(CONFIG.LABEL_CHECK);
  let changed = 0;
  const seen = seenMail_();
  const review = reviewSheet_();
  const handled = {};   // νήματα που αντιστοιχούν σε μέλος (δεν ξαναμπαίνουν ως «άγνωστος αποστολέας»)
  let toReview = 0;
  const record = (r, answer, when, thread, text, msgId) => {
    const f = Object.assign(fields_(text), personal_(text));
    if (f.postcode && !okPostcode_(f.postcode)) delete f.postcode;
    // Νέο μήνυμα (από 08/12/2026, που δεν έχει ξαναδιαβαστεί): τα στοιχεία του αντικαθιστούν τα παλιά. Αλλιώς γεμίζουν μόνο τα κενά.
    const fresh = !!msgId && !seen.has(msgId) && when >= OVERWRITE_FROM;
    const wrote = [];
    Object.keys(f).forEach(k => {
      if (col[k] == null || blank_(f[k])) return;   // ΕΚΔΟΣΗ 19: κενό / «·» / «-» δεν γράφεται ποτέ
      const cur = fmtCell_(r[k]);
      if (!cur || (fresh && cur !== f[k])) { set_(sh, col, r, k, f[k]); wrote.push(k); changed++; }
    });
    if (wrote.length) set_(sh, col, r, 'notes', [String(r.notes || '').trim(), 'Στοιχεία από email ' +
      Utilities.formatDate(when, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ' (' + wrote.map(k => MISSING_SHORT[k] || k).join(', ') + ')'].filter(Boolean).join(' · '));
    seen.add(msgId);
    // ΕΚΔΟΣΗ 8: δεν είναι σαφές αν δέχεται ή αρνείται → σύνδεσμος στο email (στη γραμμή του και στην καρτέλα «Email για έλεγχο»).
    if (answer === S.CHECK && r.status !== S.ACC && r.status !== S.DEC && msgId) {
      const msg = GmailApp.getMessageById(msgId);
      if (setMailLink_(sh, col, r, msgId, when)) changed++;
      if (msg && review.add(msg, r)) toReview++;
    }
    // Μια καταγεγραμμένη αποδοχή δεν αλλάζει· ούτε μια άρνηση γίνεται «για έλεγχο» από ασαφές μήνυμα (ΕΚΔΟΣΗ 9).
    if (r.status === S.ACC || r.status === answer || (r.status === S.DEC && answer === S.CHECK)) return;
    set_(sh, col, r, 'status', answer);
    set_(sh, col, r, 'reply_at', when);
    (answer === S.ACC ? accepted : check).addToThread(thread);
    changed++;
    if (answer === S.ACC) {   // όπως και στη φόρμα: επιβεβαίωση στο μέλος και ειδοποίηση στη Γραμματεία
      const pair = k => String(r[k] || '').split(' · ');
      const ff = { lodge: pair('lodge'), chapter: pair('chapter') };
      try { confirm_(r, ff); } catch (e) {}
      try { notify_(r, ff, S.ACC); } catch (e) {}
    }
  };
  const seenTests = testIds_();
  // Απαντήσεις από τη φόρμα/το κουμπί: θέμα «ΑΠΟΔΟΧΗ ΙΔΡΥΤΙΚΟΥ ΜΕΛΟΥΣ · … · [κωδικός]».
  // Μετράνε και όταν έρχονται από τον δικό σας λογαριασμό (π.χ. όταν απαντά κάποιος από τον υπολογιστή της Γραμματείας).
  // Οι δοκιμές («ΔΟΚΙΜΗ» στο θέμα) δεν καταχωρούνται.
  const days = full ? 120 : 3;
  GmailApp.search('subject:"' + CONFIG.ACCEPT_TAG + '" newer_than:' + days + 'd', 0, full ? 200 : 50).forEach(th => {
    handled[th.getId()] = 1;
    th.getMessages().forEach(m => {
      const subj = m.getSubject();
      if (norm_(subj).indexOf(norm_(CONFIG.ACCEPT_TAG)) < 0) return;
      if (norm_(subj).indexOf('ΔΟΚΙΜΗ') >= 0) {   // δοκιμή: μόνο στην καρτέλα «Δοκιμές», μία φορά
        const key = m.getId();
        if (!seenTests[key]) {
          const b = freshText_(m.getPlainBody()), f = fields_(b);
          const nm = (b.match(/Όνομα:\s*(.+)/) || [])[1] || '', cc = (b.match(/Conclave:\s*(.+)/) || [])[1] || '';
          logTest_('Email', nm.trim(), cc.trim(), f.lodge || '', f.chapter || '', key, personalText_(personal_(b)));
          changed++;
        }
        return;
      }
      if (norm_(m.getFrom()).indexOf(mine) >= 0 && norm_(m.getPlainBody()).indexOf(norm_(CONFIG.YES)) < 0) return;
      const id = (subj.match(/\[([a-z]+-\d+)\]/) || [])[1];
      const body = freshText_(cleanBody_(m.getPlainBody()));
      if (id && byId[id]) record(byId[id], classify_(m.getSubject() + '\n' + body), m.getDate(), th, body, m.getId());
    });
  });
  // Απαντήσεις μέσα στο νήμα της πρόσκλησης. Αυτόματος έλεγχος: μόνο νήματα με νέο μήνυμα από άλλον τις τελευταίες 3 ημέρες.
  const byThread = {}; list.forEach(r => threads_(r).forEach(t => { byThread[t] = r; }));   // ΕΚΔΟΣΗ 13: πρόσκληση + υπενθυμίσεις
  const scan = (r, th) => { handled[th.getId()] = 1; th.getMessages().slice(1).forEach(m => {
    if (norm_(m.getFrom()).indexOf(mine) >= 0) return;
    const body = freshText_(cleanBody_(m.getPlainBody()));
    record(r, classify_(body), m.getDate(), th, body, m.getId());
  }); };
  if (full) {
    list.forEach(r => threads_(r).forEach(t => {
      let th; try { th = GmailApp.getThreadById(t); } catch (e) { return; }
      if (th) scan(r, th);
    }));
  } else {
    GmailApp.search('newer_than:' + days + 'd -from:me', 0, 100).forEach(th => {
      const r = byThread[th.getId()];
      if (r) scan(r, th);
    });
  }
  // ΕΚΔΟΣΗ 8: άλλα email για το Pilgrim που δεν είναι απάντηση στην πρόσκληση (π.χ. από άλλη διεύθυνση) → καρτέλα «Email για έλεγχο».
  const byEmail = {}; list.forEach(r => { const e = norm_(String(r.email || '').trim()); if (e) byEmail[e] = r; });
  GmailApp.search(REVIEW_QUERY + ' -from:me newer_than:' + (full ? 20 : days) + 'd', 0, 100).forEach(th => {
    if (handled[th.getId()] || byThread[th.getId()]) return;
    th.getMessages().forEach(m => {
      if (norm_(m.getFrom()).indexOf(mine) >= 0) return;
      const addr = norm_((m.getFrom().match(/<([^>]+)>/) || [, m.getFrom()])[1].trim());
      if (review.add(m, byEmail[addr])) toReview++;
    });
  });
  seen.save();
  review.save();
  const msg = (changed ? changed + ' νέες απαντήσεις καταγράφηκαν.' : 'Καμία νέα απάντηση.') +
    (toReview ? ' ' + toReview + ' email θέλουν έλεγχο: καρτέλα «' + REVIEW_SHEET + '» (σύνδεσμος «📧 Άνοιγμα»).' : '');
  try { SpreadsheetApp.getActive().toast(msg, 'Region Hellas', 12); } catch (e) {}
  if (toReview) {   // ειδοποίηση με τους συνδέσμους, για να τα βρείτε εύκολα και από το κινητό
    try {
      const sh2 = SpreadsheetApp.getActive().getSheetByName(REVIEW_SHEET);
      const html = '<p>Τα παρακάτω email για το Pilgrim δεν είναι σαφή. Πατήστε «Άνοιγμα» για να τα διαβάσετε:</p><ul>' +
        review.added().map(x => '<li><b>' + esc_(x[2]) + '</b> · ' + esc_(x[3]) + ' · ' + esc_(x[4]) + '<br><i>' + esc_(String(x[5]).slice(0, 160)) +
          '</i><br><a href="' + mailLink_(x[6]) + '">📧 Άνοιγμα email</a></li>').join('') + '</ul>' +
        '<p><a href="' + SpreadsheetApp.getActive().getUrl() + '#gid=' + sh2.getSheetId() + '">Καρτέλα «' + REVIEW_SHEET + '»</a></p>';
      GmailApp.sendEmail(me_(), '[Region Hellas] ' + toReview + ' email για έλεγχο', 'Δείτε την καρτέλα «' + REVIEW_SHEET + '».', { htmlBody: html });
    } catch (e) {}
  }
}

/* ΚΟΥΜΠΙ 5 public tab: only what the site shows, no email, phone or notes */
function updatePublicSheet() {
  const n = updatePublicSheet_(rows_().list);
  SpreadsheetApp.getUi().alert('Καρτέλα «' + CONFIG.PUBLIC_SHEET + '»',
    'Ενημερώθηκε με ' + n + ' ιδρυτικά μέλη.\n\nΑν δεν το έχετε κάνει ήδη: Αρχείο → Κοινοποίηση → Δημοσίευση στον ιστό → «' + CONFIG.PUBLIC_SHEET +
    '» → Τιμές διαχωρισμένες με κόμμα (.csv) → Δημοσίευση, και στείλτε τον σύνδεσμο για τη σελίδα του site.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}
function updatePublicSheet_(list) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(CONFIG.PUBLIC_SHEET) || ss.insertSheet(CONFIG.PUBLIC_SHEET);
  const order = Object.keys(CONCLAVES);
  const tz = ss.getSpreadsheetTimeZone();
  const rows = list.filter(r => r.status === S.ACC)
    .map(r => {
      const k = conclaveKey_(r.conclave);
      const when = r.reply_at instanceof Date ? r.reply_at : (r.reply_at ? new Date(r.reply_at) : null);
      // Στήλη «Στοιχεία»: ✓ όταν έχει όλα τα στοιχεία για την αίτηση (μόνο το σημάδι, όχι τα ίδια τα στοιχεία).
      return { k, row: [String(r.name).trim(), CONCLAVES[k] ? CONCLAVES[k][0] : String(r.conclave), when && !isNaN(when) ? Utilities.formatDate(when, tz, 'yyyy-MM-dd') : '',
        missing_(r).length ? '' : '✓'] };
    })
    .sort((a, b) => (order.indexOf(a.k) - order.indexOf(b.k)) || a.row[0].localeCompare(b.row[0], 'el'))
    .map(x => x.row);
  const invited = list.filter(r => !!r.sent_at || [S.SENT, S.ACC, S.DEC, S.CHECK].indexOf(r.status) >= 0).length;
  const values = [['Ονοματεπώνυμο', 'Conclave', 'Ημ/νία αποδοχής', 'Στοιχεία']].concat(rows);
  sh.clearContents();
  sh.getRange(1, 1, values.length, 4).setNumberFormat('@').setValues(values);
  // Μόνο αριθμοί, χωρίς ονόματα: πόσοι προσκλήθηκαν συνολικά, για τη μπάρα προόδου του site.
  sh.getRange(1, 5, 2, 2).setValues([['Προσκλήθηκαν', 'Ενημερώθηκε'], [invited, Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm')]]);
  sh.setFrozenRows(1);
  return rows.length;
}

/** Αυτόματος έλεγχος απαντήσεων κάθε 30 λεπτά: όποια απάντηση έρθει με email περνά μόνη της στο φύλλο. */
function ensureHourlyCheck_() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkReplies').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkReplies').timeBased().everyMinutes(30).create();
}
function startAutoCheck() {
  ensureHourlyCheck_();
  checkReplies();
  SpreadsheetApp.getUi().alert('Αυτόματη καταχώριση', 'Οι απαντήσεις που έρχονται με email ελέγχονται πλέον κάθε 30 λεπτά και τα στοιχεία τους (Στοά, Περιστύλιο, ημ. γέννησης, διεύθυνση, κατάσταση) περνούν αυτόματα στο φύλλο.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function removeHourlyCheck() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkReplies').forEach(t => ScriptApp.deleteTrigger(t));
  SpreadsheetApp.getUi().alert('Ο αυτόματος έλεγχος απαντήσεων σταμάτησε.');
}

/* ---------- εφαρμογή ιστού: φόρμα αποδοχής (doPost) ----------
 * Ανάπτυξη → Νέα ανάπτυξη → Εφαρμογή ιστού · Εκτέλεση ως: Εγώ · Πρόσβαση: Οποιοσδήποτε.
 * Η πρόσβαση «Οποιοσδήποτε» χρειάζεται για να δέχεται τη φόρμα του site. Η σελίδα ιδρυτικών μελών
 * είναι στο site (#founding-members)· το doGet απλώς οδηγεί εκεί.
 * Μετά από κάθε αλλαγή του κώδικα: Ανάπτυξη → Διαχείριση αναπτύξεων → ✎ → Έκδοση: Νέα έκδοση → Ανάπτυξη.
 */
function secret_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('FORM_SECRET');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('FORM_SECRET', k); }
  return k;
}
function token_(id) {
  return Utilities.computeHmacSha256Signature(String(id).trim(), secret_())
    .slice(0, 12).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function webAppUrl_() {
  if (CONFIG.WEB_APP_URL) return CONFIG.WEB_APP_URL;
  try { return String(ScriptApp.getService().getUrl() || '').replace(/\/dev$/, '/exec'); } catch (e) { return ''; }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  // ΚΟΥΜΠΙ 10Α Μητρώο (σελίδα Γραμματείας): έχει δικό του κλείδωμα μόνο στην αποθήκευση, ώστε η αναζήτηση να είναι γρήγορη.
  try { const a = JSON.parse((e && e.postData && e.postData.contents) || '{}'); if (a && a.action === 'admin') return json_(admin_(a)); }
  catch (err) { return json_({ ok: false, error: 'server', detail: String(err && err.message || err) }); }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const clean = v => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120);
    const f = { lodge: [clean(d.lodge_name), clean(d.lodge_year)], chapter: [clean(d.chapter_name), clean(d.chapter_year)] };
    const okYear = y => /^\d{4}$/.test(y) && +y >= 1950 && +y <= new Date().getFullYear() + 1;
    if (clean(d.website)) return json_({ ok: true });                       // παγίδα για bots
    if (String(d.m) === '2') return json_(saveMissing_(d, clean, okYear));   // ΚΟΥΜΠΙ 9 μόνο τα πεδία που λείπουν
    if (!f.lodge[0] || !f.chapter[0] || !okYear(f.lodge[1]) || !okYear(f.chapter[1]))
      return json_({ ok: false, error: 'missing' });
    const p = {};   // προσωπικά στοιχεία: υποχρεωτικά (πρόσκληση ΚΟΥΜΠΙ 2 και ΚΟΥΜΠΙ 7)
    Object.keys(PERSONAL).forEach(k => { const v = clean(d[k]); if (v) p[k] = v; });
    if (!okDob_(p.dob) || !p.street || !p.city || !okPostcode_(p.postcode))
      return json_({ ok: false, error: 'missing' });
    p.dob = normDob_(p.dob);

    const { sh, col, list } = rows_();
    ensureFieldCols_(sh, col);
    const now = new Date();
    const id = clean(d.id);
    let r = null, status = S.ACC;
    if (id) {
      r = list.find(x => String(x.id).trim() === id);
      if (!r || clean(d.t) !== token_(id)) return json_({ ok: false, error: 'link' });
      if (d.x) {   // δοκιμαστικό email: γράφεται στην καρτέλα «Δοκιμές», όχι στη γραμμή του μέλους
        logTest_('Φόρμα', r.name, conclaveLabel_(r.conclave), f.lodge.join(' · '), f.chapter.join(' · '), '', personalText_(p));
        confirm_(Object.assign({}, r, { email: me_() }), f, p);
        return json_({ ok: true, test: true, name: String(r.name), conclave: conclaveLabel_(r.conclave) });
      }
    } else {
      // Γενική φόρμα (χωρίς προσωπικό σύνδεσμο): νέα γραμμή για έλεγχο από τη Γραμματεία.
      const name = clean(d.name), conclave = clean(d.conclave);
      if (!name || !conclave) return json_({ ok: false, error: 'missing' });
      const row = new Array(sh.getLastColumn()).fill('');
      row[col.id] = 'web-' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyMMddHHmmss');
      row[col.name] = name; row[col.conclave] = conclave; row[col.email] = clean(d.email);
      sh.appendRow(row);
      r = { _row: sh.getLastRow(), id: row[col.id], name: name, conclave: conclave, email: row[col.email] };
      status = S.CHECK;
    }
    const wasAcc = r.status === S.ACC;
    Object.keys(FIELDS).forEach(k => set_(sh, col, r, k, f[k].join(' · ')));
    Object.keys(p).forEach(k => set_(sh, col, r, k, p[k]));
    if (r.status !== S.ACC) { set_(sh, col, r, 'status', status); set_(sh, col, r, 'reply_at', now); }
    set_(sh, col, r, 'notes', [String(r.notes || '').trim(), (wasAcc ? 'Στοιχεία από φόρμα ' : 'Φόρμα αποδοχής ') + Utilities.formatDate(now, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm')].filter(Boolean).join(' · '));
    SpreadsheetApp.flush();
    try { updatePublicSheet_(rows_().list); } catch (err) {}
    try { refreshMissing_(sh, col, list); } catch (err) {}
    try { confirm_(r, f, p); } catch (err) {}
    try { notify_(r, f, wasAcc ? 'Στοιχεία μέλους' : status); } catch (err) {}
    return json_({ ok: true, name: String(r.name), conclave: conclaveLabel_(r.conclave) });
  } catch (err) {
    return json_({ ok: false, error: 'server', detail: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
/** Καρτέλα «Δοκιμές»: εδώ γράφονται οι απαντήσεις από το δοκιμαστικό email, για να βλέπετε ότι όλα δουλεύουν. */
function testSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Δοκιμές');
  if (!sh) {
    sh = ss.insertSheet('Δοκιμές');
    sh.appendRow(['Ώρα', 'Μέσω', 'Ονοματεπώνυμο', 'Conclave', FIELDS.lodge.col, FIELDS.chapter.col, 'Email id', 'Γέννηση / Διεύθυνση']);
    sh.getRange(1, 1, 1, 8).setFontWeight('bold');
  }
  return sh;
}
function logTest_(via, name, conclave, lodge, chapter, msgId, personal) {
  testSheet_().appendRow([new Date(), via, name, conclave, lodge, chapter, msgId || '', personal || '']);
}
function personalText_(p) {
  return Object.keys(PERSONAL).filter(k => p && p[k]).map(k => PERSONAL[k].label + ': ' + p[k]).join(' · ');
}
/** Προσωπικά στοιχεία από απάντηση email (όταν η φόρμα έστειλε με email): γραμμές «Ημερομηνία γέννησης: …» κ.λπ. */
function personal_(text) {
  const out = {};
  String(text || '').split(/\r?\n/).forEach(l => {
    const m = l.match(/^\s*([^:]+):\s*(.+)$/);
    if (!m) return;
    const k = Object.keys(PERSONAL).find(x => norm_(PERSONAL[x].label) === norm_(m[1]).trim());
    if (k && !out[k]) out[k] = m[2].replace(/_+/g, '').trim().slice(0, 120);
  });
  if (out.dob) { const nd = normDob_(out.dob); if (nd) out.dob = nd; else delete out.dob; }
  return out;
}
function testIds_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Δοκιμές'), seen = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 7, sh.getLastRow() - 1, 1).getValues().forEach(v => { if (v[0]) seen[v[0]] = 1; });
  return seen;
}
/** Προσθέτει στο φύλλο τις στήλες Στοά / Περιστύλιο αν δεν υπάρχουν. */
function ensureFieldCols_(sh, col) {
  const add = (k, title, color) => {
    if (col[k] != null) return;
    const c = sh.getLastColumn() + 1;
    sh.getRange(1, c).setValue(title).setFontWeight('bold').setFontColor(color);
    if (PERSONAL[k]) sh.getRange(1, c, Math.max(sh.getMaxRows(), 2), 1).setNumberFormat('@');   // π.χ. 05/03/1960 και Τ.Κ. ως κείμενο
    col[k] = c - 1;
  };
  Object.keys(FIELDS).forEach(k => add(k, FIELDS[k].col, FIELDS[k].color));
  Object.keys(PERSONAL).forEach(k => add(k, PERSONAL[k].col, '#470a6f'));
}
/** Email επιβεβαίωσης στο μέλος. */
function confirm_(r, f, p) {
  const to = String(r.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return;
  const conclave = conclaveLabel_(r.conclave);
  const line = (k, color) => '<tr><td style="padding:10px 14px;border:2px solid ' + color + ';border-radius:8px;">' +
    '<div style="font-weight:bold;color:' + color + ';font-size:14px;">' + FIELDS[k].label + ':</div>' +
    '<div style="font-size:15px;margin-top:4px;">' + esc_(f[k][0]) + ' · ' + esc_(f[k][1]) + '</div></td></tr><tr><td style="height:10px"></td></tr>';
  const html = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#292333;"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e6dfeb;border-radius:8px;overflow:hidden;">' +
    '<tr><td bgcolor="#470a6f" style="background:#470a6f;padding:22px;text-align:center;border-bottom:5px solid #c9a34a;">' +
    '<img src="' + CONFIG.EMBLEM + '" width="110" alt="" style="display:block;margin:0 auto 10px;width:110px;">' +
    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:bold;color:#fff;">REGION HELLAS</div></td></tr>' +
    '<tr><td style="padding:24px 28px;">' +
    '<p style="font-size:16px;margin:0 0 12px;">Αγαπητέ Αδελφέ <strong>' + esc_(r.name) + '</strong>,</p>' +
    '<p style="font-size:15px;line-height:1.6;margin:0 0 16px;">Η αποδοχή σας ως <strong>Ιδρυτικό Μέλος</strong> του <strong>' + esc_(conclave) + '</strong> καταχωρήθηκε. Σας ευχαριστούμε θερμά.</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' + line('lodge', FIELDS.lodge.color) + line('chapter', FIELDS.chapter.color) + '</table>' +
    (personalText_(p) ? '<p style="font-size:14px;line-height:1.7;margin:0 0 12px;padding:10px 14px;border:2px solid #470a6f;border-radius:8px;">' +
      Object.keys(PERSONAL).filter(k => p[k]).map(k => '<span style="color:#5e5265;">' + PERSONAL[k].label + ':</span> <strong>' + esc_(p[k]) + '</strong>').join('<br>') + '</p>' : '') +
    '<p style="font-size:13px;color:#5e5265;line-height:1.55;margin:8px 0 16px;">Αν κάποιο στοιχείο χρειάζεται διόρθωση, απαντήστε σε αυτό το email.<br>Your acceptance as a Founding Member has been recorded. Thank you.</p>' +
    '<p style="font-size:14px;margin:0;">Με αδελφικούς χαιρετισμούς,<br><strong>' + esc_(CONFIG.SIGNATURE_NAME) + '</strong><br><span style="color:#5e5265;font-size:13px;">' + esc_(CONFIG.SIGNATURE_ROLE) + '</span></p>' +
    '</td></tr></table></td></tr></table>';
  const text = 'Αγαπητέ Αδελφέ ' + r.name + ',\n\nΗ αποδοχή σας ως Ιδρυτικό Μέλος του ' + conclave + ' καταχωρήθηκε. Σας ευχαριστούμε θερμά.\n\n' +
    FIELDS.lodge.label + ': ' + f.lodge.join(' · ') + '\n' + FIELDS.chapter.label + ': ' + f.chapter.join(' · ') + '\n' +
    (personalText_(p) ? personalText_(p).split(' · ').join('\n') + '\n' : '') + '\n' +
    'Αν κάποιο στοιχείο χρειάζεται διόρθωση, απαντήστε σε αυτό το email.\n\nΜε αδελφικούς χαιρετισμούς,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE;
  GmailApp.sendEmail(to, 'Επιβεβαίωση αποδοχής · Ιδρυτικό Μέλος · Pilgrim Preceptors Region Hellas', text,
    { htmlBody: html, name: CONFIG.SENDER_NAME });
}
/** Σύντομη ειδοποίηση στη Γραμματεία (στον λογαριασμό που τρέχει το script). */
function notify_(r, f, status) {
  GmailApp.sendEmail(me_(), '[Region Hellas] ' + (status === S.ACC ? 'Νέα αποδοχή' : status === S.CHECK ? 'Αποδοχή για έλεγχο' : status) + ' · ' + r.name,
    r.name + '\n' + conclaveLabel_(r.conclave) + '\nΚωδικός: ' + r.id + '\n\n' +
    FIELDS.lodge.label + ' ' + f.lodge.join(' · ') + '\n' + FIELDS.chapter.label + ' ' + f.chapter.join(' · ') +
    '\n\nΚατάσταση: ' + status + '\n' + SpreadsheetApp.getActive().getUrl(), { name: CONFIG.SENDER_NAME });
}

/* ΚΟΥΜΠΙ 4 σελίδα ιδρυτικών μελών: βρίσκεται στο site (γρήγορη, χωρίς το Apps Script), με κωδικό 1966 */
const MEMBERS_PAGE = CONFIG.SITE + '#founding-members';
/** Η εφαρμογή ιστού δεν φτιάχνει πια σελίδα: όποιος ανοίξει το /exec πηγαίνει αμέσως στη σελίδα του site. */
function doGet() {
  return HtmlService.createHtmlOutput('<p style="font-family:Arial;padding:20px">Region Hellas · <a href="' + MEMBERS_PAGE + '" target="_top">Ιδρυτικά μέλη</a></p>' +
    '<script>window.top.location.href=' + JSON.stringify(MEMBERS_PAGE) + ';</script>').setTitle('Region Hellas');
}
function showAcceptancePageLink() {
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(
    '<div style="font-family:Arial;padding:4px"><p style="font-size:14px">Η σελίδα ιδρυτικών μελών είναι στο site, με κωδικό <b>1966</b>.<br>Διαβάζει την καρτέλα «Δημόσια» κάθε φορά που ανοίγει.</p>' +
    '<p><a href="' + MEMBERS_PAGE + '" target="_blank" style="display:inline-block;background:#48145f;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:bold">Άνοιγμα σελίδας ↗</a></p>' +
    '<p style="font-size:11px;color:#666;word-break:break-all">Διεύθυνση εφαρμογής ιστού (μόνο για τη φόρμα αποδοχής): ' + (webAppUrl_() || '—') + '</p></div>').setWidth(480).setHeight(220), 'Region Hellas · Ιδρυτικά μέλη');
}

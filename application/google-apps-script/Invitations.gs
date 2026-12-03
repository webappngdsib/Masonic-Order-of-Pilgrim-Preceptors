/**
 * Region Hellas · Προσκλήσεις ιδρυτικών μελών
 * Αποστολή προσωπικών προσκλήσεων από το Gmail σας, αυτόματη καταγραφή απαντήσεων
 * και ζωντανή σελίδα αποδοχών. Όλα από το μενού «Region Hellas» του φύλλου.
 */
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
  MAX_PER_RUN: 90,   // ένας προσωπικός λογαριασμός Gmail στέλνει έως ~100 email την ημέρα
  PAUSE_MS: 1500
};

// Τα δύο στοιχεία που συμπληρώνει το μέλος στην απάντησή του.
const FIELDS = {
  // key: το κομμάτι της ετικέτας που αναζητείται στην απάντηση (πιάνει και παλιότερες διατυπώσεις).
  lodge:   { label: 'Ήμουν Σεβάσμιος στη Στοά', key: 'Σεβάσμιος στη Στοά', hint: 'όνομα και αριθμός Στοάς, έτος που διατελέσατε Σεβάσμιος', color: '#1d4ed8', bg: '#eff4ff', col: 'Στοά (Σεβάσμιος)' },
  chapter: { label: 'Διετέλεσα/ω Πρώτος Άρχων στο Περιστύλιο Βασιλικής Αψίδος', key: 'Πρώτος Άρχων στο Περιστύλιο', hint: 'όνομα και αριθμός Περιστυλίου, έτος που διατελέσατε Πρώτος Άρχων', color: '#c62828', bg: '#fff1f1', col: 'Περιστύλιο (Πρώτος Άρχων)' }
};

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
    .addItem('① Δοκιμαστικό email σε εμένα', 'sendTestToMe')
    .addItem('② Αποστολή προσκλήσεων', 'sendInvitations')
    .addItem('③ Έλεγχος απαντήσεων τώρα', 'checkReplies')
    .addItem('④ Σελίδα αποδοχών', 'showAcceptancePageLink')
    .addItem('⑤ Ενημέρωση καρτέλας «Δημόσια»', 'updatePublicSheet')
    .addSeparator()
    .addItem('Διακοπή αυτόματου ελέγχου απαντήσεων', 'removeHourlyCheck')
    .addToUi();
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
  const replySubject = CONFIG.ACCEPT_TAG + ' · ' + name + ' · [' + r.id + ']';
  const replyBody = CONFIG.YES + '\n\nΌνομα: ' + name + '\nConclave: ' + conclave + '\nΚωδικός: ' + r.id + '\n\n' + replyFields_();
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
  const mailto = 'mailto:' + me_() + '?subject=' + encodeURIComponent(replySubject) + '&body=' + encodeURIComponent(replyBody);
  // Το πράσινο κουμπί ανοίγει τη φόρμα αποδοχής του site: δεν προχωρά αν λείπει Στοά ή Περιστύλιο (pop-up),
  // και μετά ανοίγει την απάντηση email με όλα συμπληρωμένα.
  const form = CONFIG.SITE + 'reply.html?n=' + encodeURIComponent(name) + '&c=' + encodeURIComponent(conclave) +
    '&id=' + encodeURIComponent(r.id) + '&to=' + encodeURIComponent(me_());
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
'<div style="font-family:Georgia,serif;font-size:16px;color:#48145f;font-weight:bold;margin:22px 0 4px;">Συμπληρώστε στην απάντησή σας</div>' +
'<p style="margin:0 0 12px;font-size:13px;color:#5e5265;line-height:1.5;">Τα δύο παρακάτω πεδία είναι <strong>υποχρεωτικά</strong>. Με το πράσινο κουμπί ανοίγει φόρμα με τα ίδια πεδία· η αποδοχή δεν στέλνεται αν δεν τα συμπληρώσετε.</p>' +
field(FIELDS.lodge) + field(FIELDS.chapter) +
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 6px;"><tr><td align="center">' +
'<a href="' + esc_(form) + '" target="_blank" style="display:inline-block;background:#1f7a3a;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;line-height:1.4;padding:15px 22px;border-radius:6px;">✔ ΝΑΙ, ΘΕΛΩ ΝΑ ΕΙΜΑΙ ΙΔΡΥΤΙΚΟ ΜΕΛΟΣ</a>' +
'</td></tr><tr><td align="center" style="padding-top:10px;font-size:13px;color:#5e5265;line-height:1.5;">Πατήστε το κουμπί, συμπληρώστε Στοά και Περιστύλιο, και πατήστε «Αποστολή» στο email που ανοίγει.<br>Εναλλακτικά, <a href="' + esc_(mailto) + '" style="color:#1f7a3a;">απαντήστε απευθείας με email</a> γράφοντας <strong>ΝΑΙ</strong> και τα δύο πεδία.</td></tr></table>' +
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
'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;">In your reply, please state the name, number and year of the <strong style="color:#1d4ed8;">Lodge of which you were Worshipful Master</strong> (blue box) and of the <strong style="color:#c62828;">Royal Arch Chapter of which you served / serve as First Principal</strong> (red box). Both are required: the green button above opens a short form that will not send your acceptance until both are filled in.</p>' +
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
'ΦΟΡΜΑ ΑΠΟΔΟΧΗΣ (Στοά και Περιστύλιο υποχρεωτικά): ' + form + '\n\n' +
'Ή απαντήστε σε αυτό το email γράφοντας:\n' + CONFIG.YES + '\n\n' +
replyFields_() + '\n' +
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
'In your reply, please state the name, number and year of the Lodge of which you were Worshipful Master and of the Royal Arch Chapter of which you served / serve as First Principal (both required).\n\n' +
'More information: ' + CONFIG.SITE + '\n\n' +
'Με αδελφικούς χαιρετισμούς · With warm fraternal regards,\n' + CONFIG.SIGNATURE_NAME + '\n' + CONFIG.SIGNATURE_ROLE + '\n';
  return { html, text };
}
function letter_() { return DriveApp.getFileById(CONFIG.LETTER_PDF_ID).getBlob(); }
function send_(to, r, pdf) {
  const m = buildEmail_(r);
  return GmailApp.createDraft(to, CONFIG.SUBJECT, m.text, { htmlBody: m.html, attachments: [pdf], name: CONFIG.SENDER_NAME }).send();
}

/* ① test */
function sendTestToMe() {
  const r = rows_().list.find(x => x.email);
  send_(me_(), r, letter_());
  SpreadsheetApp.getUi().alert('Δοκιμαστικό email',
    'Στάλθηκε στο ' + me_() + ' με τα στοιχεία του ' + r.name + '.\n\nΑνοίξτε το στο Gmail και πατήστε το πράσινο κουμπί για να δείτε την έτοιμη απάντηση.\nΤα μέλη ΔΕΝ έλαβαν τίποτα.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/* ② send */
function sendInvitations() {
  const ui = SpreadsheetApp.getUi();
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
    (left ? '\n\nΑπομένουν ' + left + '. Πατήστε ξανά «② Αποστολή προσκλήσεων» αύριο.' : '') +
    '\n\nΟι απαντήσεις καταγράφονται αυτόματα κάθε ώρα.', ui.ButtonSet.OK);
}

/* ③ replies */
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
        if (name === norm_(SUB.name)) sub.name = m[2].replace(/_+/g, '').trim();
        else if (name === norm_(SUB.year)) sub.year = m[2].replace(/_+/g, '').trim();
      }
      if (sub.name || sub.year) { out[k] = [sub.name, sub.year].filter(Boolean).join(' · '); break; }
      let v = lines[i].slice(lines[i].indexOf(':') + 1).replace(/_+/g, '').trim();
      if (lines[i].indexOf(':') < 0) v = '';
      if (!v && lines[i + 1] && !Object.keys(FIELDS).some(o => norm_(lines[i + 1]).indexOf(norm_(FIELDS[o].key)) >= 0)) v = lines[i + 1].replace(/_+/g, '').trim();
      if (v) { out[k] = v; break; }
    }
  });
  return out;
}
function label_(name) { return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name); }

function checkReplies() {
  const { sh, col, list } = rows_();
  const mine = norm_(me_());
  const byId = {}; list.forEach(r => byId[String(r.id).trim()] = r);
  const accepted = label_(CONFIG.LABEL_ACCEPTED), check = label_(CONFIG.LABEL_CHECK);
  let changed = 0;
  const record = (r, answer, when, thread, text) => {
    const f = fields_(text);
    Object.keys(f).forEach(k => { if (col[k] != null && !String(r[k] || '').trim()) { set_(sh, col, r, k, f[k]); changed++; } });
    if (r.status === S.ACC || r.status === answer) return;   // μια καταγεγραμμένη αποδοχή δεν αλλάζει
    set_(sh, col, r, 'status', answer);
    set_(sh, col, r, 'reply_at', when);
    (answer === S.ACC ? accepted : check).addToThread(thread);
    changed++;
  };
  GmailApp.search('subject:"' + CONFIG.ACCEPT_TAG + '" -in:sent newer_than:120d', 0, 200).forEach(th => {
    th.getMessages().forEach(m => {
      if (norm_(m.getFrom()).indexOf(mine) >= 0) return;
      const id = (m.getSubject().match(/\[([a-z]+-\d+)\]/) || [])[1];
      const body = freshText_(m.getPlainBody());
      if (id && byId[id]) record(byId[id], classify_(m.getSubject() + '\n' + body), m.getDate(), th, body);
    });
  });
  list.filter(r => r.thread_id).forEach(r => {
    let th; try { th = GmailApp.getThreadById(String(r.thread_id)); } catch (e) { return; }
    if (!th) return;
    th.getMessages().slice(1).forEach(m => {
      if (norm_(m.getFrom()).indexOf(mine) >= 0) return;
      const body = freshText_(m.getPlainBody());
      record(r, classify_(body), m.getDate(), th, body);
    });
  });
  updatePublicSheet_(list);
  try { SpreadsheetApp.getActive().toast(changed ? changed + ' νέες απαντήσεις καταγράφηκαν.' : 'Καμία νέα απάντηση.', 'Region Hellas', 8); } catch (e) {}
}

/* ⑤ public tab: only what the site shows, no email, phone or notes */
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
      return { k, row: [String(r.name).trim(), CONCLAVES[k] ? CONCLAVES[k][0] : String(r.conclave), when && !isNaN(when) ? Utilities.formatDate(when, tz, 'yyyy-MM-dd') : ''] };
    })
    .sort((a, b) => (order.indexOf(a.k) - order.indexOf(b.k)) || a.row[0].localeCompare(b.row[0], 'el'))
    .map(x => x.row);
  const invited = list.filter(r => !!r.sent_at || [S.SENT, S.ACC, S.DEC, S.CHECK].indexOf(r.status) >= 0).length;
  const values = [['Ονοματεπώνυμο', 'Conclave', 'Ημ/νία αποδοχής']].concat(rows);
  sh.clearContents();
  sh.getRange(1, 1, values.length, 3).setNumberFormat('@').setValues(values);
  // Μόνο αριθμοί, χωρίς ονόματα: πόσοι προσκλήθηκαν συνολικά, για τη μπάρα προόδου του site.
  sh.getRange(1, 5, 2, 2).setValues([['Προσκλήθηκαν', 'Ενημερώθηκε'], [invited, Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm')]]);
  sh.setFrozenRows(1);
  return rows.length;
}

function ensureHourlyCheck_() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'checkReplies'))
    ScriptApp.newTrigger('checkReplies').timeBased().everyHours(1).create();
}
function removeHourlyCheck() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkReplies').forEach(t => ScriptApp.deleteTrigger(t));
  SpreadsheetApp.getUi().alert('Ο αυτόματος έλεγχος απαντήσεων σταμάτησε.');
}

/* ④ live acceptance page (Deploy → Web app) */
function doGet() {
  return HtmlService.createHtmlOutput(renderAcceptances_(rows_().list, new Date()))
    .setTitle('Region Hellas · Ιδρυτικά μέλη')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function showAcceptancePageLink() {
  const ui = SpreadsheetApp.getUi();
  const url = ScriptApp.getService().getUrl();
  if (!url) {
    ui.alert('Η σελίδα δεν έχει δημοσιευτεί ακόμη',
      'Επεκτάσεις → Apps Script → Ανάπτυξη (Deploy) → Νέα ανάπτυξη → Εφαρμογή ιστού (Web app)\nΕκτέλεση ως: Εγώ · Πρόσβαση: Μόνο εγώ → Ανάπτυξη.\n\nΜετά πατήστε ξανά αυτό το μενού.', ui.ButtonSet.OK);
    return;
  }
  ui.showModalDialog(HtmlService.createHtmlOutput(
    '<div style="font-family:Arial;padding:4px"><p style="font-size:14px">Η ζωντανή σελίδα αποδοχών:</p>' +
    '<p><a href="' + url + '" target="_blank" style="display:inline-block;background:#48145f;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:bold">Άνοιγμα σελίδας ↗</a></p>' +
    '<p style="font-size:11px;color:#666;word-break:break-all">' + url + '</p></div>').setWidth(460).setHeight(190), 'Region Hellas · Ιδρυτικά μέλη');
}

function renderAcceptances_(list, now) {
  const order = ['dionysius', 'haven', 'jason', 'via'];
  const two = n => ('0' + n).slice(-2);
  const fmt = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : two(x.getDate()) + '/' + two(x.getMonth() + 1) + '/' + x.getFullYear(); };
  const invited = r => !!r.sent_at || [S.SENT, S.ACC, S.DEC, S.CHECK].indexOf(r.status) >= 0;
  const all = { total: list.length, invited: 0, acc: 0, dec: 0, fu: 0 };
  list.forEach(r => { if (invited(r)) all.invited++; if (r.status === S.ACC) all.acc++; else if (r.status === S.DEC) all.dec++; else if (r.status === S.CHECK) all.fu++; });
  all.wait = Math.max(0, all.invited - all.acc - all.dec - all.fu);
  const keys = order.concat([...new Set(list.map(r => conclaveKey_(r.conclave)))].filter(k => order.indexOf(k) < 0));
  const cards = keys.map(k => {
    const rows = list.filter(r => conclaveKey_(r.conclave) === k);
    if (!rows.length) return '';
    const c = CONCLAVES[k] || [k, ''];
    const acc = rows.filter(r => r.status === S.ACC).sort((a, b) => String(a.name).localeCompare(String(b.name), 'el'));
    const pct = Math.round(100 * acc.length / rows.length);
    return '<section class="card"><div class="head"><div><div class="city">' + esc_(c[1]) + '</div><h2>' + esc_(c[0]) + '</h2></div>' +
      '<div class="count"><b>' + acc.length + '</b>/' + rows.length + '</div></div><div class="bar"><span style="width:' + pct + '%"></span></div>' +
      (acc.length ? '<ol>' + acc.map(r => '<li><span>' + esc_(r.name) + '</span><time>' + fmt(r.reply_at) + '</time></li>').join('') + '</ol>'
                  : '<p class="none">Καμία αποδοχή ακόμη.</p>') + '</section>';
  }).join('');
  const stat = (n, l, cls) => '<div class="stat ' + (cls || '') + '"><b>' + n + '</b><span>' + l + '</span></div>';
  return '<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="300">' +
'<title>Region Hellas · Ιδρυτικά μέλη</title><style>' +
':root{--p:#48145f;--g:#c9a34a;--ink:#292333;--mut:#6e6375;--line:#e9e2ee;--ok:#1f7a3a}*{box-sizing:border-box}' +
'body{margin:0;background:#f3f0f5;color:var(--ink);font:15px/1.5 Arial,Helvetica,sans-serif}' +
'header{background:#470a6f;color:#fff;text-align:center;padding:26px 16px 22px;border-bottom:5px solid var(--g)}' +
'header img{display:block;margin:0 auto 10px;width:104px;height:auto}' +
'header small{letter-spacing:.16em;color:#e5d6ec;font-size:11px}header h1{font:bold 28px Georgia,serif;margin:6px 0 4px}header p{margin:0;color:#f0d98f;font-size:13px}' +
'main{max-width:1040px;margin:0 auto;padding:22px 16px 40px}' +
'.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:22px}' +
'.stat{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px}.stat b{display:block;font-size:28px;color:var(--p)}.stat span{color:var(--mut);font-size:13px}' +
'.stat.ok{border-top:4px solid var(--ok)}.stat.ok b{color:var(--ok)}' +
'.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}' +
'.card{background:#fff;border:1px solid var(--line);border-top:4px solid var(--g);border-radius:10px;padding:18px}' +
'.head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.city{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut)}' +
'.card h2{margin:2px 0 0;font:bold 18px Georgia,serif;color:var(--p)}.count{font-size:14px;color:var(--mut);white-space:nowrap}.count b{font-size:24px;color:var(--ok)}' +
'.bar{height:8px;background:#eee8f0;border-radius:99px;margin:12px 0 10px;overflow:hidden}.bar span{display:block;height:100%;background:var(--ok)}' +
'ol{margin:0;padding:0;list-style:none;counter-reset:n}li{display:flex;align-items:baseline;gap:8px;padding:6px 0;border-bottom:1px solid #f1ecf3;counter-increment:n}li:last-child{border:0}' +
'li::before{content:counter(n) ".";min-width:24px;text-align:right;color:var(--mut);font-size:13px}li span{flex:1;font-weight:bold}li time{white-space:nowrap;color:var(--mut);font-size:12px}.none{color:var(--mut);margin:6px 0 0}' +
'footer{text-align:center;color:var(--mut);font-size:12px;padding:0 16px 24px}' +
'</style></head><body><header><img src="' + CONFIG.EMBLEM + '" alt=""><small>THE MASONIC ORDER OF PILGRIM PRECEPTORS</small><h1>REGION HELLAS</h1><p>Ιδρυτικά μέλη · αποδοχές πρόσκλησης</p></header><main>' +
'<div class="stats">' + stat(all.acc, 'Αποδέχτηκαν', 'ok') + stat(all.invited, 'Προσκλήθηκαν') + stat(all.wait, 'Αναμένεται απάντηση') +
  stat(all.dec, 'Αρνήθηκαν') + stat(all.fu, 'Για έλεγχο') + stat(all.total, 'Σύνολο μητρώου') + '</div>' +
'<div class="grid">' + cards + '</div></main>' +
'<footer>Ενημερώθηκε ' + fmt(now) + ' ' + two(now.getHours()) + ':' + two(now.getMinutes()) + ' · ανανεώνεται αυτόματα κάθε 5 λεπτά</footer></body></html>';
}

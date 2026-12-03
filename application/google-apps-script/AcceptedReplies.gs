/**
 * Accepted replies for the Region Hellas Secretariat.
 *
 * Serves the invitation replies you have marked as accepted in Gmail to the
 * "Accepted replies" view of the website's Secretariat section.
 *
 * How replies are marked: in Gmail, put the label  Accepted replies  on each
 * reply that accepts the invitation (create the label once in Gmail).
 * The website then shows every labelled reply: sender, date, subject and a
 * preview of the email text.
 *
 * Setup (once):
 *  1. Go to https://script.google.com → New project, signed in with the Gmail
 *     account that receives the replies. Paste this file and save.
 *  2. Project Settings → Script Properties → add  ACCESS_CODE  = 1966
 *     (the code the website asks for). Optionally add  ACCEPTED_LABEL  if your
 *     Gmail label has a different name.
 *  3. Choose  setup  in the function menu and press Run; allow access to Gmail.
 *  4. Deploy → New deployment → Web app: Execute as  Me, Who has access  Anyone.
 *  5. Copy the web app URL into  REPLIES_SCRIPT_URL  in index.html.
 *
 * The emails are only returned when the request carries the right access code,
 * so the code is checked here, on Google's side, not only in the browser.
 */

const DEFAULT_LABEL = 'Accepted replies';
const MAX_THREADS = 200;
const PREVIEW_CHARS = 6000;

/** Safe to Run from the editor: asks for Gmail permission and reports what it finds. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ACCESS_CODE')) props.setProperty('ACCESS_CODE', '1966');
  const label = GmailApp.getUserLabelByName(labelName_());
  Logger.log(label
    ? 'Label "%s" found with %s conversation(s).'
    : 'Label "%s" not found: create it in Gmail and put it on the accepted replies.',
    labelName_(), label ? label.getThreads(0, MAX_THREADS).length : 0);
}

function doGet(e) {
  const code = String((e && e.parameter && e.parameter.code) || '');
  if (code !== PropertiesService.getScriptProperties().getProperty('ACCESS_CODE')) {
    return json_({ ok: false, error: 'code' });
  }
  const label = GmailApp.getUserLabelByName(labelName_());
  if (!label) return json_({ ok: false, error: 'label', label: labelName_() });

  const me = Session.getEffectiveUser().getEmail().toLowerCase();
  const replies = label.getThreads(0, MAX_THREADS).map(thread => {
    const messages = thread.getMessages();
    // The reply is the latest message in the conversation not sent by this account.
    const msg = messages.slice().reverse().find(m => !m.getFrom().toLowerCase().includes(me))
      || messages[messages.length - 1];
    const from = parseFrom_(msg.getFrom());
    return {
      id: thread.getId(),
      name: from.name,
      email: from.email,
      date: msg.getDate().toISOString(),
      subject: msg.getSubject(),
      preview: stripQuoted_(msg.getPlainBody()).slice(0, PREVIEW_CHARS),
      link: 'https://mail.google.com/mail/#all/' + thread.getId()
    };
  });
  replies.sort((a, b) => b.date.localeCompare(a.date));
  return json_({ ok: true, label: labelName_(), updated: new Date().toISOString(), replies: replies });
}

function labelName_() {
  return PropertiesService.getScriptProperties().getProperty('ACCEPTED_LABEL') || DEFAULT_LABEL;
}

function parseFrom_(from) {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1] || m[2], email: m[2] } : { name: from, email: from };
}

/** Drops the quoted original invitation below the reply, so the preview shows the answer itself. */
function stripQuoted_(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const out = [];
  for (const line of lines) {
    if (/^On .+wrote:\s*$/.test(line) || /^Στις .+έγραψε:\s*$/.test(line) || /^-{2,}\s*Original Message/i.test(line)) break;
    if (/^\s*>/.test(line)) continue;
    out.push(line);
  }
  return out.join('\n').trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Part 1 runs only inside a Secretariat session. No officer names are published.
window.Part1 = (() => {
  'use strict';
  const roles = ['Illustrious Preceptor', 'Excellent Preceptor', 'Worthy Preceptor'];
  const officeColumn = 'Αξίωμα / Office';
  // Compatibility for deployments predating the addition of the office field.
  // Scope every reference by current Conclave as members can transfer.
  const confirmed = new Map([
    ['dionysius:haven-7',roles[0]], ['haven:haven-3',roles[0]],
    ['jason:jason-6',roles[0]], ['via:via-14',roles[0]],
    ['haven:haven-14',roles[1]], ['haven:haven-19',roles[2]]
  ]);
  const officeOf = m => String(m.office ?? m[officeColumn] ?? confirmed.get(m.conclaveKey+':'+m.id) ?? '').trim();

  // Older admin endpoints omit column U. Only after an authenticated list
  // request, read the ID and office columns from that same register. No admin
  // key, names or member query parameters are transmitted in this request.
  async function officeColumnById(members) {
    const url = new URL('https://docs.google.com/spreadsheets/d/18vpWBBCI7_AVCdpJQWb2YVu5VCAHRQgDH-5zF73yMUg/gviz/tq');
    url.searchParams.set('gid', '278853040');
    url.searchParams.set('headers', '1');
    url.searchParams.set('tqx', 'out:csv');
    url.searchParams.set('tq', "select A,U where A is not null label A 'id', U 'office'");
    url.searchParams.set('t', String(Date.now()));
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 5500);
    try {
      const response = await fetch(url, {credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:stop.signal});
      if (!response.ok) throw Error();
      // Both fields are scalar codes or prescribed dropdown labels.
      const [head,...lines] = (await response.text()).replace(/^\uFEFF/,'').trim().split(/\r?\n/);
      if (head.replace(/"/g,'') !== 'id,office') throw Error();
      const map = new Map();
      for (const line of lines) {
        const match = line.match(/^"?([^",]+)"?,"?([^",]*)"?$/);
        if (!match || map.has(match[1].trim())) throw Error();
        map.set(match[1].trim(), match[2].trim());
      }
      if (!members.every(m => map.has(m.id))) throw Error();
      return map;
    } finally { clearTimeout(timer); }
  }

  async function resolveOffices(data) {
    if (!data?.ok || !Array.isArray(data.members) || !data.members.length) throw Error('Register unavailable');
    const list = data.members;
    if (list.every(m => Object.hasOwn(m,'office') || Object.hasOwn(m,officeColumn))) return {...data,officeSource:'register'};
    try {
      const map = await officeColumnById(list);
      return {...data,officeSource:'register',members:list.map(m=>({...m,office:map.get(m.id)}))};
    } catch {
      return {...data,officeSource:'snapshot'};
    }
  }

  function printedName(m) {
    const raw = String(m.name || '').replace(/\s+/g,' ').trim();
    const [surname, ...given] = raw.split(/,?\s+/);
    const name = Part2.latinName([...given, surname].filter(Boolean).join(' '));
    return name.replace(/[\p{L}\p{M}]+/gu, word => word === word.toUpperCase()
      ? word[0]+word.slice(1).toLowerCase() : word);
  }

  function nominations(members, group) {
    const candidates = members.filter(m => m.conclaveKey === group.key && Part2.accepted(m));
    if (!candidates.length) throw Error('No accepted members / Δεν υπάρχουν αποδοχές.');
    return roles.map(role => {
      const found = candidates.filter(m => officeOf(m) === role);
      if (found.length > 1) throw Error('Duplicate office / Διπλός ορισμός · ' + role);
      return found.length ? printedName(found[0]) : '';
    });
  }

  function createExporter({read, isOpen, busy, setBusy, onRead, language, result}) {
    let serial = 0, working = false;
    const links = [];
    function clear() {
      serial++;
      while (links.length) URL.revokeObjectURL(links.pop());
      result.replaceChildren();
      result.classList.remove('bad');
      if (working) { working = false; setBusy(false); }
    }
    function file(blob, title, filename) {
      const a = document.createElement('a');
      a.download = filename;
      a.href = URL.createObjectURL(blob);
      links.push(a.href);
      a.target = '_blank';
      a.rel = 'noopener';
      const caption = document.createElement('strong');
      caption.textContent = title;
      const name = document.createElement('span');
      name.textContent = filename;
      a.append(caption, name);
      return a;
    }
    async function generate(key, format = 'pdf') {
      const group = Part2.groupFor(key);
      if (!group || !isOpen() || working || busy()) return;
      clear();
      const task = serial, en = language() === 'en';
      const t = (el, english) => en ? english : el;
      const current = () => serial === task && isOpen();
      working = true;
      setBusy(true);
      result.textContent = group.title + t(' · Ανάγνωση αξιωμάτων από το μητρώο…',' · Reading register appointments…');
      result.scrollIntoView({block:'center'});
      let stage = 'register';
      try {
        const data = await read();
        if (!current()) return;
        const roster = await resolveOffices(data);
        if (!current()) return;
        onRead(roster);
        setBusy(true);
        stage = 'form';
        const names = nominations(roster.members, group);
        const {buildPacket} = await import('./packet.js');
        if (!current()) return;
        const fallback = roster.officeSource === 'snapshot';
        const files = await buildPacket(group,names,fallback);
        if (!current()) return;
        const pending = roles.filter((role,i) => !names[i]);
        const filename = group.file + '_Petition_Part_1_A4_EN' + (fallback ? '_Draft' : '');
        const title = document.createElement('strong');
        title.textContent = group.title + ' · Part 1';
        result.replaceChildren(title);
        const note = (text, warn=false) => {
          const p = document.createElement('div');
          if (warn) p.className = 'part1-warning';
          p.textContent = text;
          result.append(p);
        };
        if (fallback) note(t('Προσχέδιο · Η στήλη αξιωμάτων δεν ήταν διαθέσιμη. Ελέγξτε τις καταχωρίσεις της 31/12/2026.',
          'Draft · Office column unavailable. Check the assignments recorded on 31 December 2026.'),true);
        roles.forEach((role,i) => note(role + ' · ' + (names[i] || '—')));
        if (pending.length) note(t('Τα αξιώματα χωρίς ορισμό παραμένουν κενά.', 'Unassigned offices have been left blank.'),true);
        note(t('Συμπληρώστε τον τόπο και τις ημέρες συνεδριάσεων στο Word.',
          'Complete the meeting venue and days in Word.'));
        const row = document.createElement('div');
        row.className = 'part2-files';
        const pdf = file(files.pdf,'PDF · A4',filename+'.pdf');
        const word = file(files.docx,t('Word · Επεξεργάσιμο','Word · Editable'),filename+'.docx');
        row.append(pdf,word);
        result.append(row);
        result.scrollIntoView({block:'center'});
        const target = format === 'word' ? word : pdf;
        try { target.click(); } catch { target.focus(); }
      } catch (e) {
        if (!current()) return;
        result.classList.add('bad');
        result.textContent = stage === 'register' ? t('Δεν ήταν δυνατή η ανάγνωση του μητρώου. Δοκιμάστε ξανά.',
          'Could not read the register. Please try again.') : t('Δεν δημιουργήθηκε Part 1. ','Could not create Part 1. ') + (e.message || '');
      } finally {
        if (task === serial) { working = false; setBusy(false); }
      }
    }
    return {generate,clear};
  }
  return {roles,officeOf,resolveOffices,nominations,createExporter};
})();

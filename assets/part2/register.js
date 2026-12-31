// Shared by the member editor, the Secretariat register and the live petitions page.
// No records are bundled or persisted. The caller supplies its authenticated list operation.
window.Part2 = (() => {
  'use strict';
  const groups = [
    {key:'dionysius', title:'Dionysius the Areopagite Conclave', city:'Athens', el:'Αθήνα', banner:'banners/athens-dionysius-the-areopagite.webp', file:'Dionysius_Athens'},
    {key:'haven', title:'Pilgrim’s Haven Conclave', city:'Piraeus', el:'Πειραιάς', banner:'banners/piraeus-pilgrims-haven.webp', file:'Pilgrims_Haven_Piraeus'},
    {key:'jason', title:'Jason and Sosipater Conclave', city:'Corfu', el:'Κέρκυρα', banner:'banners/corfu-jason-and-sosipater.webp', file:'Jason_Sosipater_Corfu'},
    {key:'via', title:'Via Egnatia Conclave', city:'Thessaloniki', el:'Θεσσαλονίκη', banner:'banners/thessaloniki-via-egnatia.webp', file:'Via_Egnatia_Thessaloniki'}
  ];
  const groupFor = key => groups.find(g => g.key === key);
  const accepted = m => m.status === 'Αποδέχτηκε' && !!groupFor(m.conclaveKey);
  const eligible = m => accepted(m) && (!m.missing || /^\s*✓\s*Πλήρη\s*$/.test(m.missing));

  // Transliterate only Greek words. Preserve any Latin spelling entered in the register.
  function latinName(value){
   const map={α:'a',β:'v',γ:'g',δ:'d',ε:'e',ζ:'z',η:'i',θ:'th',ι:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o'};
   return String(value??'').replace(/[\p{Script=Greek}\p{M}]+/gu,word=>{
   const upper=word===word.toUpperCase(), initial=word[0]===word[0].toUpperCase();
   let w=word.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'');
   w=w.replace(/αυ|ευ|ηυ/g,(p,i)=>({α:'a',ε:'e',η:'i'}[p[0]])+(/[θκξπστφχψ]/.test(w[i+2]||'')||i+2===w.length?'f':'v'));
   w=w.replace(/ου/g,'ou').replace(/γγ/g,'ng').replace(/γκ/g,'gk').replace(/γξ/g,'nx').replace(/γχ/g,'nch').replace(/^μπ/g,'b').replace(/^ντ/g,'nt');
   w=[...w].map(c=>map[c]??c).join('');
   return upper?w.toUpperCase():initial?w.charAt(0).toUpperCase()+w.slice(1):w;
   });
  }

  // Columns 3 and 4 require the bodies and their numbers, not years of office.
  function bodyName(value, en) {
    const name = value
      .replace(/\s*·\s*(?:19|20)\d\d(?:[\s\d/–-]|and|και|kai)*(?=,|$)/gi, '')
      .replace(/(?:\s[-–]|[-–]\s)\s*(?:19|20)\d\d(?:\s*[-–]\s*\d{2,4})?$/, '')
      .replace(/(\d)\s+(?:το\s+)?(?:19|20)\d\d(?:[-–]\d{2,4})?(?=\s+και\s+|$)/gi, '$1')
      .replace(/\s*·\s*[?*]+$/, '').trim();
    if (!en) return name;
    return latinName(name
      .replace(/(^|[\s,])(?:υπ[.´'’]?\s*)?(?:αρ(?:ιθμ?)?|νο|no)\.?\s*(?=\d)/gi, '$1No. ')
      .replace(/\s+και\s+/gi, ' and '));
  }

  // English place names for the address field only. Preserve longer addresses and suburbs.
  function townName(value) {
    const key = value.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    const places = {ΑΘΗΝΑ:'Athens', ΑΘΗΝΑΙ:'Athens', ΠΕΙΡΑΙΑΣ:'Piraeus', ΚΕΡΚΥΡΑ:'Corfu', ΡΟΔΟΣ:'Rhodes'};
    return places[key] || latinName(value);
  }

  function row(member, en) {
    const raw = k => String(member[k] ?? '').trim().replace(/\s+/g, ' ');
    const field = k => en ? latinName(raw(k)) : raw(k);
    const town = [field('postcode'), en ? townName(raw('city')) : raw('city')].filter(Boolean).join(' ');
    return {
      name: field('name'),
      address: [field('street'), town].filter(Boolean).join('\n'),
      chapter: bodyName(raw('chapter'), en),
      lodge: bodyName(raw('lodge'), en),
      // Never infer prior membership from a proposed Conclave.
      existingConclave: field('existingConclave'),
      flagged: /Xanthopoulos|Kardamis|Chatzivangelis|\bDimas\b|Moutsos/i.test(latinName(member.name))
    };
  }

  // Every output in a batch uses the same response, independent of search, filters or old CSVs.
  function collect(members, scope, en, includeIncomplete = false) {
    const selected = scope === 'all' ? groups : groups.filter(g => g.key === scope);
    const collator = new Intl.Collator(en ? 'en-GB' : 'el-GR', {sensitivity:'base'});
    return selected.map(g => {
      const all = members.filter(m => m.conclaveKey === g.key && accepted(m));
      const complete = all.filter(eligible);
      const people = includeIncomplete ? all : complete;
      const rows = people.map(m => row(m, en)).sort((a,b) => collator.compare(a.name, b.name));
      return {...g, rows, incomplete:all.length - complete.length};
    });
  }

  function createExporter({box, read, isOpen, setBusy, onRead, position}) {
    let serial = 0, running = false;
    const urls = [];
    function clear() {
      serial++;
      urls.splice(0).forEach(url => URL.revokeObjectURL(url));
      box.replaceChildren();
      box.classList.remove('bad');
      if (running) { running = false; setBusy(false); }
    }
    function link(file, caption) {
      const a = document.createElement('a');
      const url = URL.createObjectURL(file.blob);
      urls.push(url);
      a.href = url;
      a.download = file.name;
      a.target = '_blank';
      a.rel = 'noopener';
      const b = document.createElement('strong');
      b.textContent = caption;
      const name = document.createElement('span');
      name.textContent = file.name;
      a.append(b, name);
      return a;
    }
    async function generate(scope, {en=true, ui='el', includeIncomplete=false, source} = {}) {
      if (running || !isOpen() || (scope !== 'all' && !groupFor(scope))) return;
      clear();
      const task = serial;
      const current = () => task === serial && isOpen();
      const t = (el, english) => ui === 'el' ? el : english;
      const label = g => ui === 'el' ? g.el : g.city;
      running = true;
      setBusy(true);
      position?.(scope, source);
      box.textContent = t('Ανάγνωση από το μητρώο…', 'Reading the register…');
      let stage = 'read';
      try {
        const data = await read();
        if (!current()) return;
        if (!data?.ok || !Array.isArray(data.members)) throw Error();
        const stamp = new Date().toLocaleTimeString(ui === 'el' ? 'el-GR' : 'en-GB');
        const entries = collect(data.members, scope, en, includeIncomplete);
        onRead?.(data);
        position?.(scope, source);
        setBusy(true); // The refresh may have replaced the individual buttons.
        const empty = entries.filter(g => !g.rows.length);
        if (empty.length) {
          box.classList.add('bad');
          box.textContent = t('Χωρίς επιλέξιμα μέλη σε ', 'No eligible members in ') + empty.map(label).join(', ') +
            t('. Δεν δημιουργήθηκε PDF.', '. No PDF was created.');
          return;
        }
        stage = 'pdf';
        box.textContent = t('Δημιουργία PDF A3…', 'Preparing A3 PDFs…');
        const {buildFiles} = await import('./downloads.js');
        if (!current()) return;
        const files = await buildFiles(entries, en, current);
        if (!current()) return;
        const count = entries.reduce((n, g) => n + g.rows.length, 0);
        const gaps = entries.reduce((n, g) => n + g.incomplete, 0);
        const countLabel = count === 1 ? t(' μέλος', ' member') : t(' μέλη', ' members');
        const note = includeIncomplete ? t('Με ελλείψεις', 'Incomplete included') : t('Εκτός λόγω ελλείψεων', 'Incomplete excluded');
        box.textContent = t('Μητρώο ', 'Register ') + stamp + ' · ' + count + countLabel + ' · ' + (en ? 'EN' : 'EL') +
          (gaps ? ' · ' + note + ' ' + gaps : '');
        const links = document.createElement('div');
        links.className = 'part2-files';
        if (files.combined) {
          links.append(link(files.combined, t('Ενιαίο PDF', 'Combined PDF')),
                       link(files.zip, files.individual.length + t(' χωριστά PDF · ZIP', ' separate PDFs · ZIP')));
        }
        files.individual.forEach((file,i) => links.append(link(file, label(entries[i]) + ' · ' + entries[i].rows.length)));
        box.append(links);
        // One automatic download. The file links remain available for mobile browsers.
        try { links.firstElementChild.click(); } catch { links.firstElementChild.focus(); }
      } catch (error) {
        if (!current()) return;
        box.classList.add('bad');
        box.textContent = stage === 'read'
          ? t('Δεν ήταν δυνατή η ενημέρωση από το μητρώο. Δοκιμάστε ξανά.', 'Could not refresh the register. Please retry.')
          : t('Η δημιουργία PDF απέτυχε. ', 'Could not create PDF. ') + (error?.message || '');
      } finally {
        if (task === serial) { running = false; setBusy(false); }
      }
    }
    return {generate, clear};
  }
  return {groups, groupFor, accepted, eligible, latinName, collect, createExporter};
})();

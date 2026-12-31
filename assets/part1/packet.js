// A4 master measured from the four supplied petitions. All text, the emblem
// and return details are shared. The Conclave title and nominees are merged locally.
import {zipForms} from '../part2/downloads.js?docx=1';

const wordType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const xml = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let master;
async function template() {
  if (master) return master;
  const [layout, word] = await Promise.all(['layout.json','word.json'].map(async name => {
    const r = await fetch(new URL(name, import.meta.url));
    if (!r.ok) throw Error('Could not load the A4 form.');
    return r.json();
  }));
  // Only blank assets are cached. A personalised document is never reused.
  master = {layout, word};
  return master;
}

const snapshotLabel = 'DRAFT - Verify appointments recorded on 31 December 2026';
function makeWord(word, title, names, sizes, draft) {
  const entries = Object.entries(word).map(([name, data]) => {
    if (draft && name === 'word/footer1.xml') {
      const at = data.indexOf('<w:p ');
      if (at < 0) throw Error('Invalid Part 1 footer.');
      const warning = '<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="240" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr>' +
        '<w:r><w:rPr><w:b/><w:color w:val="9B2939"/><w:sz w:val="20"/></w:rPr><w:t>' + snapshotLabel + '</w:t></w:r></w:p>';
      data = data.slice(0,at) + warning + data.slice(at);
    }
    if (name === 'word/document.xml') {
      data = data.replace('[[TITLE]]', () => xml(title));
      names.forEach((person, i) => {
        // Only modify the name run so the tab stops and title remain fixed.
        const marker = '[[OFFICE' + i + ']]';
        const index = data.indexOf(marker);
        if (index < 0) throw Error('Invalid Part 1 template.');
        const start = data.lastIndexOf('<w:r>', index);
        const end = data.indexOf('</w:r>', index);
        const run = data.slice(start, end)
          .replace(/<w:sz w:val="\d+"\/>/, '<w:sz w:val="' + (person ? sizes[i] * 2 : 24) + '"/>')
          .replace(marker, () => person ? xml(person) : '…'.repeat(16));
        data = data.slice(0, start) + run + data.slice(end);
      });
    }
    return {name, blob:new Blob([name.endsWith('.png') ? decode(data) : data])};
  });
  return zipForms(entries, wordType);
}

export async function buildPacket(group, names, draft = false) {
  const {layout,word} = await template();
  const pdf = new globalThis.jspdf.jsPDF({orientation:'portrait', unit:'pt', format:'a4',
    compress:true, putOnlyUsedFonts:true, precision:3});
  pdf.setProperties({title:group.title + ' - Petition Part 1', author:'Region Hellas'});
  for (const [font, file] of Object.entries(layout.fonts)) {
    pdf.addFileToVFS(font + '.ttf', file);
    pdf.addFont(font + '.ttf', font, 'normal');
  }
  const centre = pdf.internal.pageSize.getWidth() / 2;
  const sizes = [];
  pdf.addImage('data:image/png;base64,' + word['word/media/image1.png'], 'PNG',
    centre - 27.375, 30.5, 54.75, 51.85);
  for (const [font, size, colour, y, words] of layout.lines) {
    pdf.setFont(font, 'normal').setFontSize(size).setTextColor(colour);
    for (const [x, value] of words) {
      const placeholder = value.match(/^\[\[OFFICE([0-2])\]\]$/);
      if (placeholder) {
        const n = Number(placeholder[1]);
        const name = names[n];
        let pt = size;
        if (name) {
          while (pt > 8 && pdf.setFontSize(pt).getTextWidth(name) > 209) pt -= 0.5;
          if (pdf.setFontSize(pt).getTextWidth(name) > 211) throw Error('Officer name is too long for this form.');
          pdf.text(name, 208, y, {align:'center'});
        } else {
          pdf.setDrawColor('#333333').setLineWidth(0.6).setLineDashPattern([0.7,2.6],0);
          pdf.line(104, y, 311, y);
          pdf.setLineDashPattern([],0);
        }
        sizes[n] = pt;
      } else if (value === '[[TITLE]]' || font === 'P1Heading' || y > 780) {
        const text = value === '[[TITLE]]' ? group.title : value;
        pdf.text(text, centre, y, {align:'center'});
        if (font === 'P1Heading' && size > 20) {
          const half = pdf.getTextWidth(text) / 2;
          pdf.setDrawColor(colour).setLineWidth(0.45);
          for (const d of [5.8, 7.3]) pdf.line(centre-half, y+d, centre+half, y+d);
        }
      } else {
        pdf.text(value, x, y);
      }
    }
  }
  if (sizes.length !== 3) throw Error('Invalid Part 1 form.');
  if (draft) pdf.setFont('P1Bold','normal').setFontSize(10).setTextColor('#9b2939')
    .text(snapshotLabel, centre, 783, {align:'center'});
  return {pdf:pdf.output('blob'), docx:await makeWord(word, group.title, names, sizes, draft)};
}

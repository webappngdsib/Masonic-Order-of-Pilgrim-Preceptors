// Local PDF export. All four Part 2 originals have the same text and seven-column
// grid. Coordinates are in points, measured on the A3 portrait Word forms.
import '../vendor/jspdf.umd.min.js';

const X = [30.6, 152.55, 294.4, 414, 530.95, 642.9, 656.2, 811.35];
const TOP = 258.5, FIRST = 282.1, HEIGHT = 45.85, ROWS = 17;
const HEADINGS = [
  ['Name'], ['Address'], ['Chapter Name and No'], ['Craft Lodge Name and', 'No.'],
  ['If already a Member', 'Conclave Name & No'], ['.'], ['Signed']
];
const ORDER = 'The Masonic Order of Pilgrim Preceptors';
const RULE = [
  'To remain in regular membership of a Conclave, and, therefore of the Order, each member must remain a subscribing member of a Royal Arch Chapter under, or',
  'in amity with, the Supreme Grand Chapter of England and a subscribing Past Master of or in a Craft Lodge under, or in amity with the United Grand Lodge of',
  'England.    Any member of the Order not complying with this requirement shall be deemed no longer to be a member of the Order and, therefore of any',
  'Conclave.'
];

// The PNG embedded in the four .doc files is identical. Only the artwork and
// OFL font subsets are cached here. No roster data is stored in the module.
let artwork;
async function loadArtwork() {
  if (!artwork) {
    const response = await fetch(new URL('./artwork.json', import.meta.url));
    if (!response.ok) throw Error('Could not load the A3 form. Please retry.');
    artwork = await response.json();
  }
  return artwork;
}

function drawForm(pdf, emblem, title, index, total) {
  const centre = pdf.internal.pageSize.getWidth() / 2;
  pdf.addImage('data:image/png;base64,' + emblem, 'PNG', centre - 100.5, 36, 201, 83.15, 'order');
  pdf.setFont('PetitionTitle', 'normal').setFontSize(22).setTextColor('#7030a0');
  pdf.setDrawColor('#7030a0').setLineWidth(0.35);
  pdf.text(ORDER, centre, 136.5, {align:'center', renderingMode:'fillThenStroke'});
  pdf.setFont('PetitionText', 'normal').setFontSize(14).setTextColor('#000000');
  pdf.text('We, the undersigned, being a Past M.E.Z and Past Master of the Chapter and Lodge stated, are desirous of forming a Conclave', 36.1, 155.15);
  pdf.text('of the Order, to meet at', 36.1, 171.25);
  // The venue is to be supplied by the signatories, as in the original.
  pdf.setFillColor('#ffff00').rect(173.5, 158.2, 528, 16.3, 'F');
  pdf.text('.  '.repeat(50) + '.', 173.5, 171.25);
  pdf.text('and to be known as', 36.1, 196.55);
  pdf.text('Accordingly, we hereby Petition the Grand Master to grant a Charter for this purpose.', 36.1, 218.35);
  const titleX = /^(Jason|Pilgrim)/.test(title) ? 273.65 : 228.15;
  pdf.setFont('PetitionScript', 'normal').setFontSize(20).setTextColor('#77206d');
  pdf.text(title, titleX, 196.55);
  pdf.setFont('PetitionWarning', 'normal').setFontSize(12).setTextColor('#ff0000');
  pdf.text('PLEASE PRINT IN EVERY CASE EXCEPT FOR SIGNATURE', 36.1, 241.75);
  if (total > 1) {
    pdf.setFont('PetitionLabel', 'normal').setFontSize(10).setTextColor('#555555');
    pdf.text(index + ' / ' + total, 805.8, 241.75, {align:'right'});
  }
  pdf.setDrawColor('#000000').setLineWidth(0.5).setLineDashPattern([0.5, 1], 0);
  for (const x of X) pdf.line(x, TOP, x, FIRST + ROWS * HEIGHT);
  pdf.line(X[0], TOP, X[7], TOP);
  for (let i = 0; i <= ROWS; i++) pdf.line(X[0], FIRST + i * HEIGHT, X[7], FIRST + i * HEIGHT);
  pdf.setLineDashPattern([], 0);
  pdf.setFont('PetitionLabel', 'normal').setFontSize(10).setTextColor('#000000');
  HEADINGS.forEach((lines, i) => {
    pdf.text(lines, (X[i] + X[i+1]) / 2, lines.length === 1 ? 273.75 : 268, {align:'center', lineHeightFactor:1.155});
  });
  pdf.setFont('PetitionText', 'normal').setFontSize(11.5);
  pdf.text('25', 36.1, 1084.25);
  RULE.forEach((line, i) => pdf.text(line, 63.45, 1084.25 + i * 12.6));
  pdf.setFont('PetitionReturn', 'normal').setFontSize(12).setTextColor('#77206d');
  pdf.text('Please return to the Grand Secretary: R E Rivett, 4 Hipperson Close, Beccles, Suffolk NR34 7FB, UK', 36.1, 1145.05);
  pdf.text('Email : reg.rivett.pp5@gmail.com', 598.8, 1145.05);
}

function drawCell(pdf, value, col, row) {
  const text = String(value || '').normalize('NFC').trim();
  if (!text) return;
  const width = X[col+1] - X[col] - 10.8;
  const cx = (X[col] + X[col+1]) / 2, cy = FIRST + (row + 0.5) * HEIGHT;
  // Wrap first. Fit each cell independently so long addresses never displace
  // another petitioner or print into the neighbouring signature column.
  for (let size = 10; size >= 6; size -= 0.25) {
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text, width);
    const step = size * 1.12;
    if (lines.length * step > HEIGHT - 5 || lines.some(s => pdf.getTextWidth(s) > width + 0.1)) continue;
    lines.forEach((line, i) => pdf.text(line, cx, cy + size * 0.32 + (i - (lines.length - 1) / 2) * step, {align:'center'}));
    return;
  }
  throw Error('Entry too long for the A3 form. Check row ' + (row + 1) + ', ' + HEADINGS[col].join(' ') + '.');
}

// Each group starts a fresh sheet. A single authorised group can be exported
// without giving the renderer access to any of the other groups.
export async function makePetitionPDF(groups) {
  if (!groups.length || groups.some(g => !g.title || !g.rows.length)) throw Error('No members to export.');
  const {emblem, ...fonts} = await loadArtwork();
  const pdf = new globalThis.jspdf.jsPDF({orientation:'portrait', unit:'pt', format:'a3', compress:true, putOnlyUsedFonts:true, precision:3});
  pdf.setProperties({title:(groups.length === 1 ? groups[0].title : 'Region Hellas') + ' - Petition Part 2', author:ORDER});
  for (const [name, base64] of Object.entries(fonts)) {
    pdf.addFileToVFS(name + '.ttf', base64);
    pdf.addFont(name + '.ttf', name, 'normal');
  }
  let pages = 0;
  for (const group of groups) {
    for (let n = 0; n < group.rows.length; n += ROWS) {
      if (pages++) pdf.addPage('a3', 'portrait');
      drawForm(pdf, emblem, group.title, n / ROWS + 1, Math.ceil(group.rows.length / ROWS));
      pdf.setFont('PetitionEntry', 'normal');
      group.rows.slice(n, n + ROWS).forEach((m, row) => {
        pdf.setTextColor(m.flagged ? '#c00000' : '#000000');
        [m.name, m.address, m.chapter, m.lodge, m.existingConclave].forEach((s, col) => drawCell(pdf, s, col, row));
      });
    }
  }
  return pdf.output('blob');
}

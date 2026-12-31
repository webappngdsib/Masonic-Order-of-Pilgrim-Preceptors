import {makePetitionPDF} from './petition.js';

// PDF streams are already compressed. A small ZIP32 store writer keeps the
// four separate forms in one offline download, without a third-party service.
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
export async function zipForms(files, type = 'application/zip') {
  const local = [], directory = [];
  let offset = 0, dirSize = 0;
  const now = new Date();
  const date = ((now.getFullYear()-1980) << 9) | ((now.getMonth()+1) << 5) | now.getDate();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const bytes = new Uint8Array(await file.blob.arrayBuffer());
    const crc = crc32(bytes);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x800, true);
    header.setUint16(10, time, true);
    header.setUint16(12, date, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    new Uint8Array(central.buffer, 6, 26).set(new Uint8Array(header.buffer, 4));
    central.setUint32(42, offset, true);
    local.push(header, name, bytes);
    directory.push(central, name);
    offset += header.byteLength + name.length + bytes.length;
    dirSize += central.byteLength + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...local, ...directory, end], {type});
}

export async function buildFiles(entries, en, current) {
  const suffix = '_Petition_Part_2_A3_' + (en ? 'EN' : 'EL');
  const individual = [];
  for (const g of entries) {
    if (!current()) return;
    individual.push({name:g.file + suffix + '.pdf', blob:await makePetitionPDF([g])});
  }
  if (individual.length === 1) return {individual};
  if (!current()) return;
  const combined = {name:'Region_Hellas' + suffix + '.pdf', blob:await makePetitionPDF(entries)};
  const zip = {name:'Region_Hellas' + suffix + '.zip', blob:await zipForms(individual)};
  return {combined, individual, zip};
}

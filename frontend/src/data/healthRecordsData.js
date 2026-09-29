// Health Records Data Definitions
// All records displayed on the Farmer Health Records page come from MongoDB.

export const initialHealthRecords = [];

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export const exportHealthRecordsToCSV = (records = []) => {
  if (!records || records.length === 0) return false;

  const headers = [
    'Record ID',
    'Date',
    'Time',
    'Animal ID',
    'Animal Tag',
    'Species',
    'Record Type',
    'Issue',
    'Diagnosis',
    'Attending Doctor',
    'Status',
    'Severity',
    'Details',
  ];

  const rows = records.map((r) => [
    r.id,
    r.date,
    r.time,
    r.animalId,
    r.animalTag || r.tagNumber,
    r.species || r.category,
    r.recordType,
    r.issue,
    r.diagnosis,
    r.doctor,
    r.status,
    r.severity,
    r.details,
  ]);

  const csv = [
    headers.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `JeevRaksha_Health_Records_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
};

const pdfEscape = (value) => String(value ?? '')
  .replace(/\\/g, '\\\\')
  .replace(/\(/g, '\\(')
  .replace(/\)/g, '\\)')
  .replace(/[^\x20-\x7E]/g, ' ');

const wrapText = (value, maxChars = 92) => {
  const text = String(value ?? '');
  if (!text) return [''];
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((word) => {
    if ((line + ' ' + word).trim().length <= maxChars) {
      line = (line + ' ' + word).trim();
    } else {
      if (line) lines.push(line);
      line = word.slice(0, maxChars);
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : [''];
};

export const exportHealthRecordsToPDF = (records = []) => {
  if (!records || records.length === 0) return false;

  const title = 'JeevRaksha - Health Records';
  const generated = `Generated: ${new Date().toLocaleString()}`;
  const lines = [title, generated, ''];

  records.forEach((r, index) => {
    lines.push(`${index + 1}. ${r.recordType || 'Health Record'} | ${r.date || ''} ${r.time || ''}`);
    lines.push(`Animal: ${r.animalId || '-'} | Tag: ${r.animalTag || r.tagNumber || '-'} | Species: ${r.species || r.category || '-'}`);
    lines.push(`Issue: ${r.issue || '-'} | Diagnosis: ${r.diagnosis || '-'} | Status: ${r.status || '-'}`);
    lines.push(`Recorded By: ${r.recordedBy || '-'} | Severity: ${r.severity || '-'}`);
    wrapText(`Details: ${r.details || '-'}`).forEach((line) => lines.push(line));
    lines.push('');
  });

  const linesPerPage = 48;
  const pages = [];
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }

  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObject('');
  const pagesId = addObject('');
  const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];

  pages.forEach((pageLines) => {
    const commands = [
      'BT',
      '/F1 10 Tf',
      '50 760 Td',
      ...pageLines.map((line, i) => `${i === 0 ? '/F1 14 Tf' : '/F1 10 Tf'} (${pdfEscape(line)}) Tj 0 -15 Td`),
      'ET',
    ];
    const stream = commands.join('\n');
    const contentId = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `JeevRaksha_Health_Records_${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
};

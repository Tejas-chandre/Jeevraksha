import React from 'react';

const safeText = (value) => String(value ?? '').replace(/\r?\n/g, ' ').trim();

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const escapeCsv = (value) => `"${safeText(value).replace(/"/g, '""')}"`;

const buildPdf = (records) => {
  const lines = ['JeevRaksha - Health & Mortality Records', `Generated: ${new Date().toLocaleString('en-IN')}`, ''];
  records.forEach((r, index) => {
    lines.push(`${index + 1}. ${safeText(r.recordType)} | ${safeText(r.date)} ${safeText(r.time)}`);
    lines.push(`Animal: ${safeText(r.animalName || r.animalId || r.category || 'Group')} | Billa/Tag: ${safeText(r.animalTag || r.tagNumber || r.billaNumber || '-')}`);
    lines.push(`Species: ${safeText(r.species || r.category || '-')} | Recorded by: ${safeText(r.recordedBy || 'Farmer')}`);
    lines.push(`Details: ${safeText(r.details || r.issue || '-')}`);
    if (r.diagnosis) lines.push(`Diagnosis/Cause: ${safeText(r.diagnosis)}`);
    lines.push('');
  });

  const wrapped = [];
  lines.forEach((line) => {
    const text = safeText(line);
    if (!text) { wrapped.push(''); return; }
    for (let i = 0; i < text.length; i += 92) wrapped.push(text.slice(i, i + 92));
  });

  const pages = [];
  for (let i = 0; i < wrapped.length; i += 45) pages.push(wrapped.slice(i, i + 45));
  if (!pages.length) pages.push(['No records selected.']);

  const objects = [];
  const pageIds = [];
  const contentIds = [];
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push('');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontId = 4;
  pages.forEach((pageLines) => {
    const pageId = objects.length + 1;
    const contentId = pageId + 1;
    pageIds.push(pageId); contentIds.push(contentId);
    const commands = ['BT', '/F1 10 Tf', '48 760 Td', '13 TL'];
    pageLines.forEach((line, idx) => {
      const escaped = safeText(line).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, '?');
      if (idx === 0) commands.push('/F1 14 Tf');
      else if (idx === 1) commands.push('/F1 9 Tf');
      else if (idx === 2) commands.push('/F1 10 Tf');
      commands.push(`(${escaped}) Tj`);
      if (idx < pageLines.length - 1) commands.push('0 -13 Td');
    });
    commands.push('ET');
    const stream = commands.join('\n');
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  objects[1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj, index) => {
    offsets[index + 1] = pdf.length;
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
};

const ExportDownloadSection = ({ records = [], selectedIds = [] }) => {
  const selected = records.filter((record) => selectedIds.includes(String(record.id)));
  const disabled = selected.length === 0;

  const downloadCsv = () => {
    if (disabled) return;
    const header = ['Date', 'Time', 'Record Type', 'Animal', 'Billa/Tag', 'Species', 'Details', 'Diagnosis/Cause', 'Recorded By'];
    const rows = selected.map((r) => [r.date, r.time, r.recordType, r.animalName || r.animalId, r.animalTag || r.tagNumber || r.billaNumber, r.species || r.category, r.details || r.issue, r.diagnosis, r.recordedBy || 'Farmer']);
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `JeevRaksha_Records_${new Date().toISOString().slice(0,10)}.csv`);
  };

  const downloadPdf = () => {
    if (disabled) return;
    downloadBlob(buildPdf(selected), `JeevRaksha_Records_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  return <div className="health-card-container flex-between" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '1.25rem' }}>
    <div><h3 className="dash-section-title" style={{ fontSize: '1.15rem' }}>Export / Download</h3><p className="dash-section-subtitle">Select exactly the records you want. Select all using the header checkbox.</p><strong style={{ display: 'block', marginTop: '6px', color: selected.length ? '#047857' : '#64748b' }}>{selected.length} record{selected.length === 1 ? '' : 's'} selected</strong></div>
    <div className="flex-align" style={{ gap: '1rem', flexWrap: 'wrap' }}>
      <button type="button" className="btn-view-record-primary" disabled={disabled} style={{ height: '46px', padding: '0 1.5rem', fontSize: '0.92rem', opacity: disabled ? 0.55 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }} onClick={downloadCsv}>📥 Download Selected ({selected.length})</button>
      <button type="button" className="btn-hfilter-clear" disabled={disabled} style={{ height: '46px', padding: '0 1.5rem', fontSize: '0.92rem', opacity: disabled ? 0.55 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }} onClick={downloadPdf}>📄 Export Selected PDF ({selected.length})</button>
    </div>
  </div>;
};

export default ExportDownloadSection;

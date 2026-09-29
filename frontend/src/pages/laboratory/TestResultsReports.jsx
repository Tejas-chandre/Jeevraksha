import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import LaboratoryLayout from './LaboratoryLayout';
import { useAuth } from '../../context/AuthContext';
import { getLabData, refreshLabData, setLaboratoryUser } from './laboratoryStorage';
import intelligenceService from '../../services/intelligenceService';
import { MetricCard, EmptyState, Modal, DetailRow, statusClass } from './LaboratoryUI';

const TestResultsReports = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState({ samples: [], results: [] });
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [recording, setRecording] = useState(null);
  const [form, setForm] = useState({ result: '', remarks: '', method: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => setData(getLabData());
  const refresh = async () => {
    setBusy(true); setError('');
    try { setData(await refreshLabData()); }
    catch (e) { setError(e?.message || 'Unable to refresh laboratory results.'); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    setLaboratoryUser(user?.id);
    load();
    refresh();
    const sync = (event) => { if (!event.detail?.userId || event.detail.userId === user?.id) load(); };
    window.addEventListener('jeevraksha:laboratory-sync', sync);
    return () => window.removeEventListener('jeevraksha:laboratory-sync', sync);
  }, [user?.id]);

  useEffect(() => {
    const sampleId = location.state?.sampleId;
    if (!sampleId) return;
    const sample = (data.samples || []).find((item) => item.id === sampleId);
    if (sample?.status === 'Under Testing') setRecording(sample);
  }, [location.state, data.samples]);

  const samples = data.samples || [];
  const results = data.results || [];
  const ready = results.filter((r) => ['Negative', 'Positive', 'Inconclusive'].includes(r.result)).length;
  const positive = results.filter((r) => r.result === 'Positive').length;
  const pending = results.filter((r) => r.result === 'Pending').length;
  const awaitingSamples = samples.filter((s) => s.status === 'Under Testing' && !results.some((r) => r.sampleId === s.id && r.result !== 'Pending'));

  const filtered = useMemo(() => results.filter((r) => {
    if (filter === 'Ready' && !['Negative', 'Positive', 'Inconclusive'].includes(r.result)) return false;
    if (filter === 'Positive' && r.result !== 'Positive') return false;
    if (filter === 'Pending' && r.result !== 'Pending') return false;
    if (filter === 'Awaiting') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return [r.id, r.sampleId, r.animal, r.testType, r.result, r.status, r.caseId]
      .some((value) => String(value || '').toLowerCase().includes(q));
  }), [results, filter, search]);

  const saveResult = async (event) => {
    event.preventDefault();
    if (!recording || !form.result) return;
    setBusy(true); setError('');
    try {
      const outcome = form.result.toUpperCase();
      await intelligenceService.submitLabResult(recording.id, {
        outcome,
        result: outcome,
        findings: form.remarks,
        notes: form.remarks,
        method: form.method,
        testName: recording.testRequired || recording.testCategory || 'Laboratory Test',
      });
      const fresh = await refreshLabData();
      setData(fresh);
      setSelected((fresh.results || []).find((item) => item.sampleId === recording.id) || null);
      setRecording(null);
      setForm({ result: '', remarks: '', method: '' });
    } catch (err) {
      setError(err?.message || 'Unable to publish the laboratory result.');
    } finally { setBusy(false); }
  };

  const metrics = [
    ['Ready', ready, 'Results Ready', 'reports'],
    ['Positive', positive, 'Positive Results', 'urgent'],
    ['Pending', pending, 'Pending Results', 'clock'],
    ['Awaiting', awaitingSamples.length, 'Tests Awaiting Result', 'testing'],
  ];

  return <LaboratoryLayout activePath="/laboratory/results-reports" title="Test Results & Reports" subtitle="Publish verified laboratory findings to the same canonical JeevRaksha case." icon="📑">
    {error && <div className="jr-lab-danger">{error}<button type="button" className="jr-lab-btn small" onClick={refresh}>Retry</button></div>}
    <section className="jr-lab-panel"><div className="jr-lab-note"><strong>Clinical safety:</strong> Laboratory results provide diagnostic evidence. Final clinical interpretation and treatment decisions remain with the authorized veterinarian.</div></section>
    <section className="jr-lab-metrics">{metrics.map(([key, value, label, icon]) => <MetricCard key={key} value={value} label={label} icon={icon} iconBackground={icon === 'urgent' ? '#FFF1F2' : icon === 'clock' ? '#FFF7ED' : icon === 'testing' ? '#EFF6FF' : '#E9F8EF'} iconColor={icon === 'urgent' ? '#DC2626' : icon === 'clock' ? '#C2410C' : icon === 'testing' ? '#2563EB' : '#00A651'} active={filter === key} onClick={() => setFilter(filter === key ? 'All' : key)} />)}</section>
    <section className="jr-lab-panel"><div className="jr-lab-filter"><input className="jr-lab-input" placeholder="Search result, case, sample or test..." value={search} onChange={(e) => setSearch(e.target.value)} /><select className="jr-lab-select" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option><option>Ready</option><option>Positive</option><option>Pending</option><option>Awaiting</option></select><button type="button" className="jr-lab-btn" onClick={() => { setSearch(''); setFilter('All'); }}>Reset</button></div></section>
    <section className="jr-lab-two-col">
      <div className="jr-lab-panel"><div className="jr-lab-panel-header"><div><h2>Laboratory Results</h2><p>{filtered.length} canonical result records.</p></div><span className="jr-lab-count-pill">{filtered.length}</span></div>{filtered.length ? <div className="jr-lab-table-wrap"><table className="jr-lab-table"><thead><tr><th>RESULT ID</th><th>CASE / SAMPLE</th><th>TEST TYPE</th><th>RESULT</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{filtered.map((r) => <tr className="clickable-row" key={r.id} onClick={() => setSelected(r)}><td><strong>{r.id}</strong></td><td>{r.caseId || '—'}<br /><span className="jr-lab-muted">{r.sampleId || '—'}</span></td><td>{r.testType || '—'}</td><td><span className={`jr-lab-status ${statusClass(r.result)}`}>{r.result || '—'}</span></td><td><span className={`jr-lab-status ${statusClass(r.status)}`}>{r.status || '—'}</span></td><td><button type="button" className="jr-lab-btn small" onClick={(e) => { e.stopPropagation(); setSelected(r); }}>View</button></td></tr>)}</tbody></table></div> : <EmptyState icon="📑" title="No test results" text="Published or pending canonical laboratory results will appear here." />}</div>
      <div className="jr-lab-panel"><div className="jr-lab-panel-header"><div><h2>Result Details</h2><p>Stored diagnostic evidence and report information.</p></div></div>{selected ? <div className="jr-lab-panel-body"><div className="jr-lab-detail-list"><DetailRow label="Result ID" value={selected.id} /><DetailRow label="Case ID" value={selected.caseId} /><DetailRow label="Sample ID" value={selected.sampleId} /><DetailRow label="Test Type" value={selected.testType} /><DetailRow label="Result" value={selected.result} /><DetailRow label="Tested On" value={selected.testedOn && new Date(selected.testedOn).toLocaleString()} /><DetailRow label="Remarks" value={selected.remarks} /></div>{selected.result === 'Positive' && <div className="jr-lab-danger">⚠ Positive laboratory evidence requires veterinarian review and appropriate response.</div>}<div className="jr-lab-actions"><button type="button" className="jr-lab-btn primary" onClick={() => window.print()}>🖨 Generate / Print Report</button></div></div> : <EmptyState icon="📄" title="Select a result" text="Choose a result to inspect its stored laboratory details." />}</div>
    </section>
    <section className="jr-lab-panel"><div className="jr-lab-panel-header"><div><h2>Tests Awaiting Result Entry</h2><p>{awaitingSamples.length} samples currently under testing without a final result.</p></div><span className="jr-lab-count-pill">{awaitingSamples.length}</span></div>{awaitingSamples.length ? <div className="jr-lab-panel-body">{awaitingSamples.map((s) => <div className="jr-lab-list-item" key={s.id}><div><strong>{s.id}</strong><div className="jr-lab-muted">{s.caseId || 'Case'} · {s.testRequired || s.testCategory || 'Laboratory Test'}</div></div><button type="button" className="jr-lab-btn primary" onClick={() => { setRecording(s); setForm({ result: '', remarks: '', method: '' }); }}>Record Result</button></div>)}</div> : <EmptyState icon="✅" title="No pending result entries" text="Start testing on a received sample before publishing a result." />}</section>
    {recording && <Modal title="Record Test Result" subtitle={`Publish a laboratory finding for ${recording.id}.`} onClose={() => setRecording(null)}><form onSubmit={saveResult}><div className="jr-lab-detail-grid"><DetailRow label="Case ID" value={recording.caseId} /><DetailRow label="Sample ID" value={recording.id} /><DetailRow label="Test" value={recording.testRequired || recording.testCategory} /><DetailRow label="Animal" value={recording.animalType || recording.species} /></div><div className="jr-lab-form-grid" style={{ marginTop: '15px' }}><div className="jr-lab-field"><label>Result *</label><select className="jr-lab-select" required value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })}><option value="">Select result</option><option value="NEGATIVE">Negative</option><option value="POSITIVE">Positive</option><option value="INCONCLUSIVE">Inconclusive</option><option value="PENDING">Pending</option></select></div><div className="jr-lab-field"><label>Test Method</label><input className="jr-lab-input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} placeholder="e.g. PCR, ELISA, microscopy" /></div><div className="jr-lab-field full"><label>Verified Findings / Remarks</label><textarea className="jr-lab-textarea" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Record laboratory observations only; do not infer a diagnosis beyond the test result." /></div></div><div className="jr-lab-actions"><button type="button" className="jr-lab-btn" onClick={() => setRecording(null)}>Cancel</button><button type="submit" disabled={busy} className="jr-lab-btn primary">{busy ? 'Publishing…' : 'Publish Result'}</button></div></form></Modal>}
  </LaboratoryLayout>;
};

export default TestResultsReports;

import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import LaboratoryLayout from './LaboratoryLayout';
import { useAuth } from '../../context/AuthContext';
import { getLabData, refreshLabData, setLaboratoryUser } from './laboratoryStorage';
import intelligenceService from '../../services/intelligenceService';
import { MetricCard, EmptyState, Modal, DetailRow, statusClass } from './LaboratoryUI';

const SampleManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState({ samples: [], tests: [] });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [card, setCard] = useState('All');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => setData(getLabData());
  const refresh = async () => {
    setBusy(true); setError('');
    try { setData(await refreshLabData()); }
    catch (e) { setError(e?.message || 'Unable to refresh laboratory samples.'); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    setLaboratoryUser(user?.id);
    load();
    refresh();
    const sync = (e) => { if (!e.detail?.userId || e.detail.userId === user?.id) load(); };
    window.addEventListener('jeevraksha:laboratory-sync', sync);
    return () => window.removeEventListener('jeevraksha:laboratory-sync', sync);
  }, [user?.id]);

  useEffect(() => {
    const id = location.state?.sampleId;
    if (id) {
      const found = (data.samples || []).find((x) => x.id === id || x.sampleId === id);
      if (found) setSelected(found);
    }
  }, [location.state, data.samples]);

  const samples = data.samples || [];
  const filtered = useMemo(() => samples.filter((s) => {
    if (card === 'Received' && s.status !== 'Received') return false;
    if (card === 'Testing' && s.status !== 'Under Testing') return false;
    if (card === 'Urgent' && !(s.priority === 'High' && !['Reported', 'Rejected'].includes(s.status))) return false;
    if (status !== 'All' && s.status !== status) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return [s.id, s.caseId, s.farmerName, s.village, s.animalType, s.animalId, s.sampleType, s.testRequired, s.referredBy]
      .some((v) => String(v || '').toLowerCase().includes(q));
  }), [samples, card, status, search]);

  const changeStatus = async (sample, action) => {
    setBusy(true); setError('');
    try {
      await intelligenceService.sampleCustody(sample.id, {
        action,
        notes: action === 'RECEIVE' ? 'Sample received by laboratory.' : 'Laboratory testing started.',
      });
      const fresh = await refreshLabData();
      setData(fresh);
      setSelected((fresh.samples || []).find((item) => item.id === sample.id) || null);
    } catch (e) {
      setError(e?.message || 'Unable to update the canonical sample workflow.');
    } finally { setBusy(false); }
  };

  const metrics = [
    ['All', samples.length, 'Total Samples', 'samples'],
    ['Received', samples.filter((s) => s.status === 'Received').length, 'Received', 'clock'],
    ['Testing', samples.filter((s) => s.status === 'Under Testing').length, 'Under Testing', 'testing'],
    ['Urgent', samples.filter((s) => s.priority === 'High' && !['Reported', 'Rejected'].includes(s.status)).length, 'Urgent Samples', 'urgent'],
  ];

  return <LaboratoryLayout
    activePath="/laboratory/sample-management"
    title="Sample Management"
    subtitle="Receive and manage diagnostic samples referred through the JeevRaksha clinical workflow."
    icon="🧪"
    action={<button type="button" className="jr-lab-btn primary" onClick={refresh} disabled={busy}>{busy ? 'Refreshing…' : '↻ Refresh Inbox'}</button>}
  >
    {error && <div className="jr-lab-danger">{error} <button type="button" className="jr-lab-btn small" onClick={refresh}>Retry</button></div>}
    <section className="jr-lab-panel"><div className="jr-lab-note"><strong>Authoritative intake:</strong> Samples arrive here only after an assigned Veterinarian or Para-veterinary worker refers them. Laboratory officers cannot create disconnected samples.</div></section>
    <section className="jr-lab-metrics">{metrics.map(([key, value, label, icon]) => <MetricCard key={key} value={value} label={label} icon={icon} iconBackground={icon === 'clock' ? '#FFF7ED' : icon === 'testing' ? '#EFF6FF' : icon === 'urgent' ? '#FFF1F2' : '#E9F8EF'} iconColor={icon === 'clock' ? '#C2410C' : icon === 'testing' ? '#2563EB' : icon === 'urgent' ? '#DC2626' : '#00A651'} active={card === key} onClick={() => { setCard(key); setStatus('All'); }} />)}</section>
    <section className="jr-lab-panel"><div className="jr-lab-filter"><input className="jr-lab-input" placeholder="Search by Case ID, Sample ID, Farmer, Village or Animal..." value={search} onChange={(e) => setSearch(e.target.value)} /><select className="jr-lab-select" value={status} onChange={(e) => { setStatus(e.target.value); setCard('All'); }}><option>All</option><option>Received</option><option>Under Testing</option><option>Collected</option><option>In Transit</option><option>Reported</option><option>Rejected</option></select><button type="button" className="jr-lab-btn" onClick={() => { setSearch(''); setStatus('All'); setCard('All'); }}>Reset</button></div></section>
    <section className="jr-lab-panel"><div className="jr-lab-panel-header"><div><h2>Diagnostic Sample Register</h2><p>{filtered.length} MongoDB-backed sample records</p></div><span className="jr-lab-count-pill">{filtered.length}</span></div>{filtered.length ? <div className="jr-lab-table-wrap"><table className="jr-lab-table"><thead><tr><th>CASE / SAMPLE</th><th>FARMER / VILLAGE</th><th>ANIMAL / ID</th><th>SAMPLE TYPE</th><th>TEST</th><th>STATUS</th><th>PRIORITY</th><th>ACTION</th></tr></thead><tbody>{filtered.map((s) => <tr className="clickable-row" key={s.id} onClick={() => setSelected(s)}><td><strong>{s.caseId || '—'}</strong><br /><span className="jr-lab-muted">{s.id}</span></td><td><strong>{s.farmerName || '—'}</strong><br /><span className="jr-lab-muted">{s.village || '—'}</span></td><td>{s.animalType || s.species || '—'}{s.animalId ? ` / ${s.animalId}` : ''}</td><td>{s.sampleType || '—'}</td><td>{s.testRequired || s.testCategory || '—'}</td><td><span className={`jr-lab-status ${statusClass(s.status)}`}>{s.status || '—'}</span></td><td><span className={`jr-lab-status ${statusClass(s.priority)}`}>{s.priority || 'Medium'}</span></td><td><button type="button" className="jr-lab-btn small" onClick={(e) => { e.stopPropagation(); setSelected(s); }}>View</button></td></tr>)}</tbody></table></div> : <EmptyState icon="🧪" title="No referred samples" text="Samples referred by Veterinarians or Para-veterinary workers will appear automatically after backend synchronization." action={<button type="button" className="jr-lab-btn primary" onClick={refresh}>Refresh Inbox</button>} />}</section>
    {selected && <Modal wide title="Sample Details" subtitle={`${selected.caseId || 'Case pending'} • ${selected.id}`} onClose={() => setSelected(null)}><div className="jr-lab-detail-grid"><DetailRow label="Case ID" value={selected.caseId} /><DetailRow label="Sample ID" value={selected.id} /><DetailRow label="Status" value={selected.status} /><DetailRow label="Farmer" value={selected.farmerName} /><DetailRow label="Farm ID" value={selected.farmId} /><DetailRow label="Village / Location" value={selected.village} /><DetailRow label="Animal / Species" value={selected.animalType || selected.species} /><DetailRow label="Animal ID" value={selected.animalId} /><DetailRow label="Sample Type" value={selected.sampleType} /><DetailRow label="Test Required" value={selected.testRequired || selected.testCategory} /><DetailRow label="Priority" value={selected.priority} /><DetailRow label="Referred By" value={selected.referredBy} /><DetailRow label="Collection Date" value={selected.collectionDate} /></div>{selected.fieldNotes && <div className="jr-lab-note">{selected.fieldNotes}</div>}<div className="jr-lab-actions"><button type="button" className="jr-lab-btn" onClick={() => setSelected(null)}>Close</button>{['Collected', 'In Transit'].includes(selected.status) && <button type="button" disabled={busy} className="jr-lab-btn primary" onClick={() => changeStatus(selected, 'RECEIVE')}>Receive Sample</button>}{selected.status === 'Received' && <button type="button" disabled={busy} className="jr-lab-btn primary" onClick={() => changeStatus(selected, 'START_TESTING')}>Start Testing</button>}{selected.status === 'Under Testing' && <button type="button" disabled={busy} className="jr-lab-btn primary" onClick={() => navigate('/laboratory/results-reports', { state: { sampleId: selected.id } })}>Record Result</button>}</div></Modal>}
  </LaboratoryLayout>;
};
export default SampleManagement;

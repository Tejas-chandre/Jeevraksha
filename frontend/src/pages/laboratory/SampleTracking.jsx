import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LaboratoryLayout from './LaboratoryLayout';
import { useAuth } from '../../context/AuthContext';
import { getLabData, refreshLabData, setLaboratoryUser } from './laboratoryStorage';
import { MetricCard, EmptyState, Modal, DetailRow, statusClass } from './LaboratoryUI';

const actionLabel = (action = '') => ({
  COLLECTED: 'Collected in field',
  TRANSFER: 'Dispatched', TRANSFERRED: 'Dispatched', DISPATCH: 'Dispatched', DISPATCHED: 'Dispatched', IN_TRANSIT: 'In transit',
  RECEIVE: 'Received by laboratory', RECEIVED: 'Received by laboratory',
  START_TESTING: 'Testing started', TESTING: 'Testing update', TESTING_UPDATED: 'Testing update', PROCESSING: 'Testing update',
  RESULT_PUBLISHED: 'Result published', REJECT: 'Sample rejected', REJECTED: 'Sample rejected',
}[String(action).toUpperCase()] || String(action || 'Sample event').replaceAll('_', ' '));

const SampleTracking = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ samples: [] });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => setData(getLabData());
  const refresh = async () => {
    setBusy(true); setError('');
    try { setData(await refreshLabData()); }
    catch (e) { setError(e?.message || 'Unable to load sample tracking.'); }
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

  const samples = data.samples || [];
  const metrics = {
    total: samples.length,
    received: samples.filter((s) => s.status === 'Received').length,
    testing: samples.filter((s) => s.status === 'Under Testing').length,
    done: samples.filter((s) => s.status === 'Reported').length,
  };
  const filtered = useMemo(() => samples.filter((s) => {
    if (filter === 'Received' && s.status !== 'Received') return false;
    if (filter === 'Testing' && s.status !== 'Under Testing') return false;
    if (filter === 'Completed' && s.status !== 'Reported') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return [s.id, s.caseId, s.farmerName, s.animalType, s.animalId, s.sampleType, s.testRequired, s.village, s.referredBy]
      .some((value) => String(value || '').toLowerCase().includes(q));
  }), [samples, filter, search]);

  const timeline = (sample) => (sample.custodyEvents || [])
    .slice()
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .map((event) => ({
      id: event.eventId || `${event.action}-${event.timestamp}`,
      label: actionLabel(event.action),
      value: event.timestamp,
      actor: event.actorName || event.actorRole || '',
      notes: event.notes || '',
    }));

  const cards = [
    ['All', metrics.total, 'Total Samples', 'samples'],
    ['Received', metrics.received, 'Received', 'clock'],
    ['Testing', metrics.testing, 'Under Testing', 'testing'],
    ['Completed', metrics.done, 'Reported', 'reports'],
  ];

  return <LaboratoryLayout activePath="/laboratory/sample-tracking" title="Sample Tracking" subtitle="Track canonical diagnostic samples and their chain of custody." icon="📍" action={<button type="button" className="jr-lab-btn primary" disabled={busy} onClick={refresh}>{busy ? 'Refreshing…' : '↻ Refresh'}</button>}>
    {error && <div className="jr-lab-danger">{error}</div>}
    <section className="jr-lab-metrics">{cards.map(([key, value, label, icon]) => <MetricCard key={key} value={value} label={label} icon={icon} iconBackground={icon === 'clock' ? '#FFF7ED' : icon === 'testing' ? '#EFF6FF' : '#E9F8EF'} iconColor={icon === 'clock' ? '#C2410C' : icon === 'testing' ? '#2563EB' : '#00A651'} active={filter === key} onClick={() => setFilter(filter === key ? 'All' : key)} />)}</section>
    <section className="jr-lab-panel"><div className="jr-lab-filter"><input className="jr-lab-input" placeholder="Search by Case ID, Sample ID, Farmer, Animal or Location..." value={search} onChange={(e) => setSearch(e.target.value)} /><select className="jr-lab-select" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option><option>Received</option><option>Testing</option><option>Completed</option></select><button type="button" className="jr-lab-btn" onClick={() => { setSearch(''); setFilter('All'); }}>Reset</button></div></section>
    <section className="jr-lab-panel"><div className="jr-lab-panel-header"><div><h2>Sample Tracking Register</h2><p>{filtered.length} canonical MongoDB sample records.</p></div><span className="jr-lab-count-pill">{filtered.length}</span></div>{filtered.length ? <div className="jr-lab-table-wrap"><table className="jr-lab-table"><thead><tr><th>CASE / SAMPLE</th><th>FARMER / ANIMAL</th><th>SAMPLE TYPE</th><th>TEST</th><th>STATUS</th><th>LOCATION</th><th>ACTION</th></tr></thead><tbody>{filtered.map((s) => <tr key={s.id} className="clickable-row" onClick={() => setSelected(s)}><td><strong>{s.caseId || '—'}</strong><br /><span className="jr-lab-muted">{s.id}</span></td><td>{s.farmerName || '—'}<br /><span className="jr-lab-muted">{s.animalType || '—'} {s.animalId ? `• ${s.animalId}` : ''}</span></td><td>{s.sampleType || '—'}</td><td>{s.testRequired || s.testCategory || '—'}</td><td><span className={`jr-lab-status ${statusClass(s.status)}`}>{s.status || '—'}</span></td><td>{s.village || s.location || '—'}</td><td><button type="button" className="jr-lab-btn small" onClick={(e) => { e.stopPropagation(); setSelected(s); }}>View</button></td></tr>)}</tbody></table></div> : <EmptyState icon="📍" title="No samples to track" text="Assigned diagnostic samples will appear after backend synchronization." />}</section>
    {selected && <Modal wide title="Sample Tracking Details" subtitle={`Chain of custody • ${selected.id}`} onClose={() => setSelected(null)}><div className="jr-lab-detail-grid"><DetailRow label="Case ID" value={selected.caseId} /><DetailRow label="Sample ID" value={selected.id} /><DetailRow label="Status" value={selected.status} /><DetailRow label="Farmer" value={selected.farmerName} /><DetailRow label="Village / Location" value={selected.village || selected.location} /><DetailRow label="Sample Type" value={selected.sampleType} /><DetailRow label="Test Required" value={selected.testRequired || selected.testCategory} /><DetailRow label="Priority" value={selected.priority} /></div><div className="jr-lab-timeline"><h3>Chain of Custody</h3>{timeline(selected).length ? timeline(selected).map((item) => <div className="jr-lab-timeline-item" key={item.id}><span className="jr-lab-timeline-dot" /><div><strong>{item.label}</strong><small>{item.value ? new Date(item.value).toLocaleString() : '—'}{item.actor ? ` • ${item.actor}` : ''}</small>{item.notes && <small>{item.notes}</small>}</div></div>) : <p className="jr-lab-muted">No custody events are available yet.</p>}</div><div className="jr-lab-actions"><button type="button" className="jr-lab-btn" onClick={() => setSelected(null)}>Close</button>{selected.status === 'Under Testing' && <button type="button" className="jr-lab-btn primary" onClick={() => navigate('/laboratory/results-reports', { state: { sampleId: selected.id } })}>Record Result</button>}</div></Modal>}
  </LaboratoryLayout>;
};

export default SampleTracking;

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GovernmentLayout from './components/GovernmentLayout';
import { KpiGrid, Panel, ChartPlaceholder, EmptyState } from './components/GovernmentPrimitives';
import governmentData from './services/governmentDataService';

const KPI_META = [
  ['Active health cases', '🩺', '/government/surveillance'],
  ['Suspected cases', '🔎', '/government/surveillance'],
  ['Confirmed outbreaks', '🚨', '/government/surveillance'],
  ['Vaccination coverage', '💉', '/government/vaccinations'],
  ['Pending samples', '🧪', '/government/laboratory'],
  ['Reported mortality', '📉', '/government/mortality'],
  ['High-risk areas', '🗺️', '/government/risk-map'],
  ['Open field actions', '👨‍⚕️', '/government/field-operations'],
];

export default function GovernmentDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const payload = await governmentData.overview();
      setData(payload);
      setError('');
    } catch (e) {
      setError(e.message || 'Government analytics could not be loaded.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const kpis = useMemo(() => KPI_META.map(([label, icon, path], index) => ({
    label,
    icon,
    key: data?.kpis?.[index]?.key || label,
    value: data?.kpis?.[index]?.value,
    note: data?.kpis?.[index]?.note,
    onClick: () => navigate(path),
  })), [data, navigate]);

  const meta = data?.meta || {};
  const alerts = data?.alerts || [];

  return <GovernmentLayout title="Government Command Dashboard" subtitle="Jurisdiction-wide animal-health surveillance, early warning and coordinated response.">
    {error && <div className="gov-error">{error}</div>}

    <section className="gov-command-ribbon">
      <div className="gov-command-primary">
        <div>
          <h3>Unified Animal Health Command Centre</h3>
          <p>Farmer reports, field verification, veterinary decisions and laboratory evidence are aggregated here into one operational view for rapid government response.</p>
        </div>
        <button type="button" className="gov-command-badge" onClick={load}>{refreshing ? 'Refreshing…' : '↻ Refresh live data'}</button>
      </div>
      <div className="gov-command-mini"><strong>{meta.farmers ?? '—'}</strong><span>Farmers in jurisdiction</span></div>
      <div className="gov-command-mini"><strong>{meta.animals ?? '—'}</strong><span>Livestock records</span></div>
      <div className="gov-command-mini"><strong>{meta.labResults ?? '—'}</strong><span>Laboratory results</span></div>
    </section>

    <KpiGrid items={kpis} />

    <div className="gov-grid-2">
      <Panel title="Disease & mortality trend" subtitle="Last seven days from live operational records">
        <ChartPlaceholder title="Live trend" data={data?.charts?.trend || []} />
      </Panel>
      <Panel title="Current risk distribution" subtitle="Risk concentration by reporting area">
        <ChartPlaceholder title="Live risk distribution" kind="pie" data={data?.charts?.risk || []} />
      </Panel>
    </div>

    <Panel title="Critical alerts" subtitle="High-severity cases that require authority attention">
      {alerts.length ? <div className="gov-alert-list">{alerts.map((alert) => <button type="button" className="gov-alert-row" key={alert.id} onClick={() => navigate('/government/surveillance')}>
        <span className="gov-alert-dot" />
        <span className="gov-alert-copy"><strong>{alert.title}</strong><small>{alert.location}</small></span>
        <span className="gov-alert-meta"><b>{alert.severity}</b><small>{alert.status}</small></span>
      </button>)}</div> : <EmptyState title="No live critical alerts" text="High-severity operational cases will appear here automatically." />}
    </Panel>
  </GovernmentLayout>;
}

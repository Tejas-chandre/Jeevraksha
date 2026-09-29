import React from 'react';

const metric = (label, value) => (
  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 800 }}>{label}</div>
    <div style={{ marginTop: 3, fontSize: 14, color: '#0F172A', fontWeight: 800 }}>{value ?? '—'}</div>
  </div>
);

export default function AnimalFingerprintPanel({ fingerprint, loading, error }) {
  if (loading) return <div style={{ padding: 16, color: '#64748B' }}>Building animal health fingerprint…</div>;
  if (error) return <div style={{ padding: 16, color: '#92400E', background: '#FFFBEB', borderRadius: 12 }}>Fingerprint unavailable: {error}</div>;
  if (!fingerprint) return null;
  const deviations = fingerprint.recentDeviations || [];
  return (
    <section style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: 18, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 17, color: '#0F172A' }}>Animal Health Fingerprint</h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748B' }}>One timeline built from backend health events, vaccination, treatment, telemetry and risk history.</p>
        </div>
        <span style={{ alignSelf: 'flex-start', padding: '5px 10px', borderRadius: 999, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 900 }}>{fingerprint.currentHealthState || 'UNKNOWN'}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginTop: 14 }}>
        {metric('Prior cases', fingerprint.priorCases?.length || 0)}
        {metric('Vaccination gaps', fingerprint.vaccinationGaps?.length || 0)}
        {metric('Recent treatments', fingerprint.recentTreatments?.length || 0)}
        {metric('Risk results', fingerprint.riskHistory?.length || 0)}
      </div>
      {deviations.length > 0 && <div style={{ marginTop: 14 }}>
        <strong style={{ fontSize: 12, color: '#334155' }}>Recent baseline deviations</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {deviations.slice(0, 6).map((d) => <span key={d.signal} style={{ padding: '6px 9px', borderRadius: 999, background: '#F1F5F9', fontSize: 12, color: '#334155' }}>{d.signal}: {d.deviation > 0 ? '+' : ''}{d.deviation}{d.percentageChange != null ? ` (${d.percentageChange > 0 ? '+' : ''}${d.percentageChange}%)` : ''}</span>)}
        </div>
      </div>}
    </section>
  );
}

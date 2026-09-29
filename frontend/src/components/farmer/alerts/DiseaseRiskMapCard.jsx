import React from 'react';

const DiseaseRiskMapCard = ({ alerts = [], onToastNotice }) => {
  const high = alerts.filter((a) => a.severity === 'High' || a.priority === 'High').length;
  const medium = alerts.filter((a) => a.severity === 'Medium' || a.severity === 'Warning' || a.priority === 'Medium').length;
  const total = alerts.length;

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Disease Risk Map</h3>
        <p className="dash-section-subtitle">Risk information calculated from stored alerts and surveillance records.</p>
      </div>

      <div className="health-card-container" style={{ padding: '24px' }}>
        {total === 0 ? (
          <div className="lab-empty">No regional disease-risk records are available for this account yet.</div>
        ) : (
          <div className="map-card-2grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: '24px' }}>
            <div className="map-visual-placeholder" style={{ background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '24px', minHeight: '260px' }}>
              <div className="flex-between">
                <span className="farm-id-badge">🗺️ Stored Surveillance Records</span>
                <div className="flex-align" style={{ gap: '0.5rem', fontSize: '11px', fontWeight: 700 }}>
                  <span>🟢 Low: {Math.max(0, total - high - medium)}</span>
                  <span>🟡 Medium: {medium}</span>
                  <span>🔴 High: {high}</span>
                </div>
              </div>
              <div style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                Map visualization will use the geographic fields stored with your surveillance/alert records.
              </div>
            </div>

            <div className="map-summary-panel flex-col">
              <span className="detail-field-lbl">CURRENT STORED RISK DATA</span>
              <h4 style={{ fontSize: '20px', fontWeight: 800, color: '#102A43', margin: '4px 0 12px' }}>
                {total} alert records
              </h4>
              <div className="risk-metric-box flex-between" style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', color: '#64748b' }}>High priority</span>
                <strong style={{ fontSize: '16px', color: '#102A43' }}>{high}</strong>
              </div>
              <div className="risk-metric-box flex-between" style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <span style={{ fontSize: '13px', color: '#64748b' }}>Medium priority</span>
                <strong style={{ fontSize: '16px', color: '#102A43' }}>{medium}</strong>
              </div>
              <button type="button" className="btn-primary-green-auto" style={{ width: '100%', height: '42px', marginTop: 'auto' }} onClick={() => onToastNotice && onToastNotice('Detailed risk view uses stored surveillance data.')}>
                View Detailed Risk →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiseaseRiskMapCard;

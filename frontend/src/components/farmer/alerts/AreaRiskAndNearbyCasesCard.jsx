import React from 'react';

const AreaRiskAndNearbyCasesCard = ({ nearbyCases = [], onToastNotice }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="area-risk-2grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="health-card-container">
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <div>
              <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>📍 Area Risk Alerts</h4>
              <p className="health-card-section-sub">Geographical surveillance information stored for your account.</p>
            </div>
          </div>
          <div className="area-info-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '14px', marginBottom: '16px' }}>
            {nearbyCases.length ? (
              <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5 }}>There are {nearbyCases.length} stored nearby surveillance records.</p>
            ) : (
              <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>No area-risk records are currently available.</p>
            )}
          </div>
          <button type="button" className="btn-primary-green-auto" style={{ width: '100%', height: '42px' }} onClick={() => onToastNotice && onToastNotice('Area risk details are based on stored records.')}>
            View Area Risk Details →
          </button>
        </div>

        <div className="health-card-container">
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <div>
              <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>🦠 Nearby Reported Cases</h4>
              <p className="health-card-section-sub">Recent field officer checkups and reported cases.</p>
            </div>
            <span className="results-count-pill">{nearbyCases.length} active logs</span>
          </div>
          <div className="nearby-cases-list flex-col" style={{ gap: '10px' }}>
            {nearbyCases.length ? nearbyCases.map((c, idx) => (
              <div key={c.id || idx} className="case-row-card flex-between" style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px' }}>
                <div>
                  <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>{c.disease || c.title || 'Reported case'}</strong>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>📍 {c.location || 'Location not provided'}{c.cases ? ` • ${c.cases}` : ''}</span>
                </div>
                <span className="rtype-badge rtype-neutral" style={{ fontSize: '11px' }}>{c.updated || c.date || 'Recorded'}</span>
              </div>
            )) : <div className="lab-empty">No nearby cases are stored for this account.</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AreaRiskAndNearbyCasesCard;

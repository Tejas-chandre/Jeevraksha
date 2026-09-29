import React from 'react';

export const getSeverityBadge = (severity) => {
  switch (severity) {
    case 'HIGH':
      return <span className="rtype-badge rtype-red">🔴 HIGH PRIORITY</span>;
    case 'MEDIUM':
      return <span className="rtype-badge rtype-orange">🟠 MEDIUM PRIORITY</span>;
    default:
      return <span className="rtype-badge rtype-blue">🔵 GENERAL ADVISORY</span>;
  }
};

const PriorityAlertsGrid = ({ alerts = [], onViewAlertDetail, onMarkAsRead }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Priority Alerts</h3>
        <p className="dash-section-subtitle">Important alerts that may require immediate attention.</p>
      </div>

      <div className="priority-alerts-2grid">
        {alerts.map((alt) => (
          <div key={alt.id} className={`priority-alert-card severity-${alt.severity.toLowerCase()}`}>
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              {getSeverityBadge(alt.severity)}
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>⏰ {alt.timestamp}</span>
            </div>

            <h4 style={{ fontSize: '18px', fontWeight: 700, color: '#102A43', marginBottom: '8px' }}>
              {alt.title}
            </h4>

            <div className="flex-align" style={{ gap: '1rem', fontSize: '13px', color: '#475569', marginBottom: '10px' }}>
              <span>📍 <strong>{alt.location}</strong></span>
              <span>🐄 <strong>{alt.affectedSpecies}</strong></span>
            </div>

            <p style={{ fontSize: '14px', color: '#334155', marginBottom: '18px', lineHeight: 1.5 }}>
              {alt.description}
            </p>

            <div className="flex-between" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginTop: 'auto' }}>
              <div className="flex-align" style={{ gap: '0.6rem' }}>
                <button
                  type="button"
                  className="btn-primary-green-auto"
                  style={{ height: '36px', padding: '0 1rem', fontSize: '13px' }}
                  onClick={() => onViewAlertDetail(alt)}
                >
                  View Alert
                </button>

                <button
                  type="button"
                  className="btn-secondary-white-auto"
                  style={{ height: '36px', padding: '0 1rem', fontSize: '13px' }}
                  onClick={() => onMarkAsRead(alt.id)}
                >
                  {alt.status === 'Read' ? '✓ Read' : 'Mark as Read'}
                </button>
              </div>

              {alt.status === 'Unread' && (
                <span className="unread-dot-badge">NEW</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PriorityAlertsGrid;

import React from 'react';
import { getSeverityBadge } from './PriorityAlertsGrid';

const DiseaseAlertsTableCard = ({ alerts = [], onViewAlertDetail }) => {
  return (
    <div className="health-table-card-container" style={{ marginBottom: '28px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '18px' }}>Disease Alerts</h3>
          <p className="dash-section-subtitle">Reported disease risks affecting livestock in nearby areas.</p>
        </div>
        <span className="results-count-pill">{alerts.length} active risk notices</span>
      </div>

      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Disease / Risk</th>
              <th>Affected Livestock</th>
              <th>Location</th>
              <th>Date</th>
              <th>Severity</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((item) => (
              <tr key={item.id} className="table-data-row">
                <td>
                  <strong style={{ color: '#102A43' }}>{item.disease}</strong>
                </td>
                <td>{item.affected}</td>
                <td>📍 {item.location}</td>
                <td>{item.date}</td>
                <td>{getSeverityBadge(item.severity)}</td>
                <td>
                  <span className={`rtype-badge ${item.status === 'Unread' ? 'rtype-orange' : 'rtype-neutral'}`}>
                    {item.status === 'Unread' ? '🔔 Unread' : '✓ Read'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-primary-green-auto"
                    style={{ height: '32px', padding: '0 0.85rem', fontSize: '12px' }}
                    onClick={() => onViewAlertDetail(item)}
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DiseaseAlertsTableCard;

import React from 'react';
import { getSeverityBadge } from './PriorityAlertsGrid';

const AlertHistoryTableCard = ({ history = [], onViewAlertDetail, onToastNotice }) => {
  return (
    <div className="health-table-card-container" style={{ marginBottom: '28px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '18px' }}>Alert History</h3>
          <p className="dash-section-subtitle">Archived notifications and past epidemiological advisories.</p>
        </div>
        <button
          type="button"
          className="btn-hfilter-clear"
          onClick={() => onToastNotice && onToastNotice('Showing complete historical log (30 entries)')}
        >
          View All History →
        </button>
      </div>

      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Alert</th>
              <th>Type</th>
              <th>Severity</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item) => (
              <tr key={item.id} className="table-data-row">
                <td>{item.date}</td>
                <td>
                  <strong style={{ color: '#102A43' }}>{item.alert}</strong>
                </td>
                <td>
                  <span className="hrec-by-pill">{item.type}</span>
                </td>
                <td>{getSeverityBadge(item.severity)}</td>
                <td>
                  <span className={`rtype-badge ${item.status === 'Unread' ? 'rtype-orange' : 'rtype-neutral'}`}>
                    {item.status === 'Unread' ? '🔔 Unread' : '✓ Read'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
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

export default AlertHistoryTableCard;

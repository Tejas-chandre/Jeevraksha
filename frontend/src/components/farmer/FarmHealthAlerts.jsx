import React from 'react';
import { useNavigate } from 'react-router-dom';

const defaultAlerts = [
  {
    id: 'ALT-01',
    severity: 'Warning',
    icon: '⚠️',
    title: 'Vaccination Due',
    description: '2 animals require upcoming vaccination.',
    route: '/farmer/vaccination',
  },
  {
    id: 'ALT-02',
    severity: 'Info',
    icon: '🩺',
    title: 'Veterinary Attention',
    description: '1 animal requires veterinary review.',
    route: '/farmer/health-records',
  },
  {
    id: 'ALT-03',
    severity: 'Warning',
    icon: '📋',
    title: 'Mortality Pattern',
    description: 'Recent mortality reports require monitoring.',
    route: '/farmer/mortality-report',
  },
];

const FarmHealthAlerts = ({ alerts }) => {
  const navigate = useNavigate();
  const alertsList = (alerts && alerts.length > 0) ? alerts : defaultAlerts;

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Farm Alerts</h3>
          <p className="dash-section-subtitle">Active notifications requiring attention.</p>
        </div>
      </div>

      {alertsList.length > 0 ? (
        <div className="farm-alerts-list-grid">
          {alertsList.map((alt) => (
            <div key={alt.id || alt.title} className="farm-alert-card-item">
              <div className="farm-alert-card-header flex-between">
                <div className="flex-align">
                  <span className="alert-icon-box">{alt.icon || '⚠️'}</span>
                  <h4 className="alert-card-title">{alt.title}</h4>
                </div>
                <span className={`badge ${alt.severity === 'High' ? 'badge-danger' : 'badge-warning'}`}>
                  {alt.severity || 'Notice'}
                </span>
              </div>

              <p className="alert-card-description">{alt.description}</p>

              <button
                type="button"
                className="btn-alert-details"
                onClick={() => navigate(alt.route || '/farmer/alerts')}
              >
                View Details →
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-alerts-card flex-align">
          <span className="no-alerts-check-icon">✓</span>
          <div>
            <h4 className="no-alerts-title">No urgent alerts</h4>
            <p className="no-alerts-msg">Your farm currently has no critical health alerts.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FarmHealthAlerts;

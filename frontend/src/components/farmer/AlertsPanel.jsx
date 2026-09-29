import React from 'react';

const alerts = [
  {
    type: 'warning',
    icon: '💉',
    title: 'Vaccination Due Soon',
    message: 'FMD booster dose for Cattle-001 is due on 28 Aug 2026.',
  },
  {
    type: 'info',
    icon: '🩺',
    title: 'Veterinary Follow-up Required',
    message: 'Follow-up inspection scheduled for Animal #A102 on 26 Aug 2026.',
  },
  {
    type: 'danger',
    icon: '🚨',
    title: 'Health Issue Needs Attention',
    message: 'Animal #A301 (Goat) requires health checkup due to reduced feed intake.',
  },
  {
    type: 'success',
    icon: '📢',
    title: 'Government Livestock Advisory',
    message: 'Monsoon disease prevention protocol issued by District Department.',
  },
];

const AlertsPanel = () => {
  return (
    <div className="farmer-card-section">
      <h3 className="section-title">Alerts & Advisories</h3>
      <p className="section-sub">Important health alerts, due dates & government notices</p>

      <div className="alerts-list">
        {alerts.map((alt, idx) => (
          <div key={idx} className={`alert-card alert-${alt.type}`}>
            <span className="alert-card-icon">{alt.icon}</span>
            <div className="alert-card-text">
              <strong className="alert-card-title">{alt.title}</strong>
              <p className="alert-card-msg">{alt.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AlertsPanel;

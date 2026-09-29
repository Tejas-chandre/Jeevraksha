import React, { useState } from 'react';

const AlertPreferencesCard = ({ onToastNotice }) => {
  const [diseaseAlerts, setDiseaseAlerts] = useState(true);
  const [vacReminders, setVacReminders] = useState(true);
  const [weatherAdvisories, setWeatherAdvisories] = useState(true);
  const [localRiskAlerts, setLocalRiskAlerts] = useState(true);

  const handleToggle = (setter, name, val) => {
    setter(!val);
    if (onToastNotice) {
      onToastNotice(`${name} notifications updated to ${!val ? 'ENABLED' : 'DISABLED'}`);
    }
  };

  return (
    <div className="health-card-container" style={{ marginBottom: '28px' }}>
      <div className="flex-between" style={{ marginBottom: '16px' }}>
        <div>
          <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>Alert Preferences</h4>
          <p className="health-card-section-sub">Choose which notifications you want to receive.</p>
        </div>
        <span className="rtype-badge rtype-green">🟢 Active SMS & In-App Alerts</span>
      </div>

      <div className="alert-prefs-4grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
        {/* ITEM 1 */}
        <div className="pref-item-card flex-between" style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>🔔 Disease Alerts</strong>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Epidemiological risks</span>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${diseaseAlerts ? 'active' : ''}`}
            onClick={() => handleToggle(setDiseaseAlerts, 'Disease Alerts', diseaseAlerts)}
          >
            {diseaseAlerts ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* ITEM 2 */}
        <div className="pref-item-card flex-between" style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>💉 Vac Reminders</strong>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Schedule & due dates</span>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${vacReminders ? 'active' : ''}`}
            onClick={() => handleToggle(setVacReminders, 'Vaccination Reminders', vacReminders)}
          >
            {vacReminders ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* ITEM 3 */}
        <div className="pref-item-card flex-between" style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>🌦️ Weather Advisories</strong>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Monsoon & heat alerts</span>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${weatherAdvisories ? 'active' : ''}`}
            onClick={() => handleToggle(setWeatherAdvisories, 'Weather Advisories', weatherAdvisories)}
          >
            {weatherAdvisories ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* ITEM 4 */}
        <div className="pref-item-card flex-between" style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>📍 Local Risk Alerts</strong>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Village outbreak notices</span>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${localRiskAlerts ? 'active' : ''}`}
            onClick={() => handleToggle(setLocalRiskAlerts, 'Local Risk Alerts', localRiskAlerts)}
          >
            {localRiskAlerts ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertPreferencesCard;

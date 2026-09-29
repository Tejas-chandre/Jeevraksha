import React, { useState } from 'react';

const NotificationSettingsCard = ({ onToastNotice }) => {
  const [diseaseAlerts, setDiseaseAlerts] = useState(true);
  const [vacReminders, setVacReminders] = useState(true);
  const [vetUpdates, setVetUpdates] = useState(true);
  const [advisoryNotices, setAdvisoryNotices] = useState(true);

  const handleToggle = (setter, name, val) => {
    setter(!val);
    if (onToastNotice) {
      onToastNotice(`${name} notifications updated to ${!val ? 'ENABLED' : 'DISABLED'}.`);
    }
  };

  return (
    <div className="health-card-container" style={{ height: '100%' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>Notification Settings</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '14px' }}>Choose what notifications you want to receive.</p>

      <div className="notification-toggles-stack flex-col" style={{ gap: '10px' }}>
        {/* ITEM 1 */}
        <div className="flex-between" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <div className="flex-align" style={{ gap: '0.75rem' }}>
            <span>🔔</span>
            <div>
              <strong style={{ fontSize: '13px', color: '#102A43', display: 'block' }}>Disease Alerts</strong>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Immediate local risk warnings</span>
            </div>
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
        <div className="flex-between" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <div className="flex-align" style={{ gap: '0.75rem' }}>
            <span>💉</span>
            <div>
              <strong style={{ fontSize: '13px', color: '#102A43', display: 'block' }}>Vaccination Reminders</strong>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Immunization due notices</span>
            </div>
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
        <div className="flex-between" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <div className="flex-align" style={{ gap: '0.75rem' }}>
            <span>🩺</span>
            <div>
              <strong style={{ fontSize: '13px', color: '#102A43', display: 'block' }}>Veterinary Updates</strong>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Assistance request updates</span>
            </div>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${vetUpdates ? 'active' : ''}`}
            onClick={() => handleToggle(setVetUpdates, 'Veterinary Updates', vetUpdates)}
          >
            {vetUpdates ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* ITEM 4 */}
        <div className="flex-between" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <div className="flex-align" style={{ gap: '0.75rem' }}>
            <span>📢</span>
            <div>
              <strong style={{ fontSize: '13px', color: '#102A43', display: 'block' }}>Advisory Notifications</strong>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Government weather advisories</span>
            </div>
          </div>
          <button
            type="button"
            className={`toggle-switch-btn ${advisoryNotices ? 'active' : ''}`}
            onClick={() => handleToggle(setAdvisoryNotices, 'Advisory Notifications', advisoryNotices)}
          >
            {advisoryNotices ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettingsCard;

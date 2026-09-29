import React, { useState } from 'react';
import { getStatusBadge } from './VaccinationRecordsTable';

const UpcomingVaccinationsGrid = ({ records = [], onViewDetails }) => {
  const [toastMessage, setToastMessage] = useState('');

  const upcomingList = records.filter(
    (r) => r.status === 'Due Soon' || r.status === 'Upcoming' || r.status === 'Overdue'
  );

  const handleSetReminder = (animalId) => {
    setToastMessage(`Vaccination reminder set for ${animalId}`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block flex-between" style={{ marginBottom: '12px' }}>
        <div>
          <h3 className="dash-section-title">Upcoming Vaccinations</h3>
          <p className="dash-section-subtitle">Vaccinations scheduled for your livestock.</p>
        </div>
        {toastMessage && (
          <div className="toast-notification-badge flex-align" style={{ background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0', padding: '0.4rem 1rem', borderRadius: '10px', fontWeight: 700, fontSize: '0.85rem' }}>
            🔔 {toastMessage}
          </div>
        )}
      </div>

      <div className="upcoming-vac-3grid">
        {upcomingList.map((item) => (
          <div key={item.id} className="upcoming-vac-card">
            <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
              <div className="flex-align" style={{ gap: '0.6rem' }}>
                <span style={{ fontSize: '1.4rem' }}>💉</span>
                <strong style={{ color: '#102A43', fontSize: '1.05rem' }}>{item.animalId}</strong>
              </div>
              {getStatusBadge(item.status)}
            </div>

            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#102A43', marginBottom: '0.35rem' }}>
              {item.vaccineName}
            </h4>
            <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: '1rem' }}>
              Due Date: <strong style={{ color: '#102A43' }}>{item.nextDueDate}</strong>
            </p>

            <div className="flex-between" style={{ gap: '0.6rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
              <button
                type="button"
                className="btn-hfilter-clear"
                style={{ height: '36px', padding: '0 0.85rem', fontSize: '0.82rem' }}
                onClick={() => onViewDetails(item)}
              >
                View
              </button>

              <button
                type="button"
                className="btn-view-record-primary"
                style={{ height: '36px', padding: '0 0.85rem', fontSize: '0.82rem' }}
                onClick={() => handleSetReminder(item.animalId)}
              >
                Set Reminder
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UpcomingVaccinationsGrid;

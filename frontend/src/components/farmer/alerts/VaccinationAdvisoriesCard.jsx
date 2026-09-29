import React from 'react';
import { useNavigate } from 'react-router-dom';

const VaccinationAdvisoriesCard = ({ vaccinations = [] }) => {
  const navigate = useNavigate();
  const actionable = vaccinations.filter((item) => ['Upcoming', 'Due Soon', 'Due', 'Overdue'].includes(item.status));
  const upcoming = actionable.filter((item) => item.status !== 'Overdue').slice(0, 1);
  const overdue = actionable.filter((item) => item.status === 'Overdue').slice(0, 1);

  const renderItem = (item, overdueItem = false) => (
    <div className="vac-adv-box" style={{ background: overdueItem ? '#fef2f2' : '#f0fdf4', border: `1px solid ${overdueItem ? '#fecaca' : '#bbf7d0'}`, padding: '16px 20px', borderRadius: '14px' }}>
      <div className="flex-between" style={{ marginBottom: '8px' }}>
        <span className={`rtype-badge ${overdueItem ? 'rtype-red' : 'rtype-green'}`}>{overdueItem ? '⚠️ OVERDUE' : '💉 UPCOMING'}</span>
        <span style={{ fontSize: '12px', color: overdueItem ? '#991b1b' : '#166534', fontWeight: 700 }}>{item.dueDate || item.nextDueDate || 'Date not provided'}</span>
      </div>
      <h5 style={{ fontSize: '16px', fontWeight: 700, color: overdueItem ? '#991b1b' : '#15803d', marginBottom: '4px' }}>{item.vaccineName || item.vaccine || 'Vaccination'}</h5>
      <p style={{ fontSize: '13px', color: overdueItem ? '#b91c1c' : '#166534', marginBottom: '12px' }}>
        {item.animalTag || item.animalId || item.species || 'Registered livestock'}
      </p>
      <button type="button" className={overdueItem ? 'btn-danger-red-auto' : 'btn-primary-green-auto'} style={{ height: '36px', fontSize: '12px' }} onClick={() => navigate('/farmer/vaccination')}>
        View Vaccination
      </button>
    </div>
  );

  return (
    <div className="health-card-container" style={{ marginBottom: '28px' }}>
      <div className="flex-between" style={{ marginBottom: '16px' }}>
        <div>
          <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>Vaccination Advisories</h4>
          <p className="health-card-section-sub">Immunization action items for your registered livestock.</p>
        </div>
        <button type="button" className="btn-hfilter-clear" onClick={() => navigate('/farmer/vaccination')}>View All Vaccinations →</button>
      </div>

      {actionable.length === 0 ? (
        <div className="lab-empty">No vaccination action items are currently stored for this account.</div>
      ) : (
        <div className="vaccination-advisories-2grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
          {upcoming.length ? renderItem(upcoming[0], false) : <div className="lab-empty">No upcoming vaccinations.</div>}
          {overdue.length ? renderItem(overdue[0], true) : <div className="lab-empty">No overdue vaccinations.</div>}
        </div>
      )}
    </div>
  );
};

export default VaccinationAdvisoriesCard;

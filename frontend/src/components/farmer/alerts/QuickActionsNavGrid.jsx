import React from 'react';
import { useNavigate } from 'react-router-dom';

const QuickActionsNavGrid = () => {
  const navigate = useNavigate();

  const actions = [
    {
      icon: '🩺',
      title: 'Contact Veterinarian',
      desc: 'Request visit or tele-consultation',
      route: '/farmer/veterinary-assistance',
      btnText: 'Contact Vet →',
      btnClass: 'btn-primary-green-auto',
    },
    {
      icon: '💉',
      title: 'View Vaccinations',
      desc: 'Check immunization schedules',
      route: '/farmer/vaccination',
      btnText: 'Vaccinations →',
      btnClass: 'btn-secondary-white-auto',
    },
    {
      icon: '🐄',
      title: 'View Health Records',
      desc: 'Access complete medical logs',
      route: '/farmer/health-records',
      btnText: 'Health Records →',
      btnClass: 'btn-secondary-white-auto',
    },
    {
      icon: '📋',
      title: 'Report Health Issue',
      desc: 'Submit disease or symptom report',
      route: '/farmer/report-health-issue',
      btnText: 'Report Issue →',
      btnClass: 'btn-secondary-white-auto',
    },
  ];

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Quick Actions</h3>
        <p className="dash-section-subtitle">Navigate to health management tools.</p>
      </div>

      <div className="quick-actions-nav-4grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
        {actions.map((act, idx) => (
          <div key={idx} className="vet-action-card">
            <div className="vet-card-icon-box vicon-green">{act.icon}</div>
            <h4 className="vet-card-title">{act.title}</h4>
            <p className="vet-card-desc">{act.desc}</p>
            <button
              type="button"
              className={act.btnClass}
              style={{ width: '100%', height: '38px', fontSize: '13px' }}
              onClick={() => navigate(act.route)}
            >
              {act.btnText}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuickActionsNavGrid;

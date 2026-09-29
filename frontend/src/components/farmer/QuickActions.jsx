import React from 'react';
import { useNavigate } from 'react-router-dom';

const actionsList = [
  {
    icon: '➕',
    title: 'Add Livestock',
    description: 'Register a new animal',
    route: '/farmer/livestock',
    colorClass: 'qc-green',
  },
  {
    icon: '🚨',
    title: 'Report Health Issue',
    description: 'Report symptoms or illness',
    route: '/farmer/report-health-issue',
    colorClass: 'qc-red',
  },
  {
    icon: '📋',
    title: 'Report Mortality',
    description: 'Report an animal death',
    route: '/farmer/mortality-report',
    colorClass: 'qc-amber',
  },
  {
    icon: '🩺',
    title: 'Request Vet Assistance',
    description: 'Contact a veterinary professional',
    route: '/farmer/veterinary-assistance',
    colorClass: 'qc-blue',
  },
  {
    icon: '💉',
    title: 'Add Vaccination',
    description: 'Record a vaccination',
    route: '/farmer/vaccination',
    colorClass: 'qc-purple',
  },
];

const QuickActions = () => {
  const navigate = useNavigate();

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Quick Actions</h3>
        <p className="dash-section-subtitle">Common tasks you may need.</p>
      </div>

      <div className="quick-actions-cards-grid">
        {actionsList.map((act) => (
          <div
            key={act.title}
            className="quick-action-card-item"
            onClick={() => navigate(act.route)}
          >
            <div className="qa-card-header flex-between">
              <div className={`qa-icon-circle ${act.colorClass}`}>{act.icon}</div>
              <span className="qa-arrow-icon">→</span>
            </div>
            <div className="qa-card-body">
              <h4 className="qa-card-title">{act.title}</h4>
              <p className="qa-card-desc">{act.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;

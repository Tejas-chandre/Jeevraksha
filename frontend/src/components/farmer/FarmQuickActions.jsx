import React from 'react';
import { useNavigate } from 'react-router-dom';

const quickActions = [
  {
    icon: '➕',
    title: 'Add Livestock',
    description: 'Register a new animal',
    route: '/farmer/livestock',
    colorClass: 'qc-green',
  },
  {
    icon: '🩺',
    title: 'Report Health Issue',
    description: 'Report illness or symptoms',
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
    icon: '👨‍⚕️',
    title: 'Request Veterinary Assistance',
    description: 'Get help from a veterinarian',
    route: '/farmer/veterinary-assistance',
    colorClass: 'qc-blue',
  },
  {
    icon: '💉',
    title: 'Add Vaccination',
    description: 'Record vaccination',
    route: '/farmer/vaccination',
    colorClass: 'qc-purple',
  },
];

const FarmQuickActions = () => {
  const navigate = useNavigate();

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Quick Actions</h3>
        <p className="dash-section-subtitle">Common tasks and shortcuts for your farm.</p>
      </div>

      <div className="quick-actions-cards-grid">
        {quickActions.map((act) => (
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

export default FarmQuickActions;

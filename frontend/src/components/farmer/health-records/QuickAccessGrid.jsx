import React from 'react';

const quickAccessItems = [
  {
    type: 'Vaccination',
    title: 'Vaccination History',
    desc: 'View vaccination records',
    icon: '💉',
    colorClass: 'qc-green',
  },
  {
    type: 'Treatment',
    title: 'Treatment History',
    desc: 'View treatment records',
    icon: '💊',
    colorClass: 'qc-amber',
  },
  {
    type: 'Laboratory Report',
    title: 'Lab Reports',
    desc: 'View laboratory reports',
    icon: '🧪',
    colorClass: 'qc-indigo',
  },
  {
    type: 'Veterinary Visit',
    title: 'Veterinary Visits',
    desc: 'View veterinary visits',
    icon: '🩺',
    colorClass: 'qc-purple',
  },
  {
    type: 'Health Issue',
    title: 'Health Issues',
    desc: 'View reported health issues',
    icon: '🚨',
    colorClass: 'qc-red',
  },
];

const QuickAccessGrid = ({ onSelectTypeFilter }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '12px' }}>
        <h3 className="dash-section-title">QUICK ACCESS</h3>
        <p className="dash-section-subtitle">Quickly access specific health records.</p>
      </div>

      <div className="quick-access-5grid">
        {quickAccessItems.map((item) => (
          <div
            key={item.title}
            className="quick-access-card"
            onClick={() => onSelectTypeFilter && onSelectTypeFilter(item.type)}
          >
            <div className="qa-card-icon-box">{item.icon}</div>
            <h4 className="qa-card-title">{item.title}</h4>
            <p className="qa-card-desc">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuickAccessGrid;

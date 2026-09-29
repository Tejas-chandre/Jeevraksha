import React from 'react';

const prevItems = [
  {
    icon: '💧',
    title: 'Clean Water',
    desc: 'Provide safe and clean drinking water free from pathogens.',
  },
  {
    icon: '🌾',
    title: 'Feed & Hygiene',
    desc: 'Keep feed storage dry and feeding troughs disinfected daily.',
  },
  {
    icon: '🛡️',
    title: 'Biosecurity',
    desc: 'Limit unnecessary contact with outside or unregistered animals.',
  },
  {
    icon: '🐄',
    title: 'Isolation',
    desc: 'Separate sick animals immediately into isolated quarantine bays.',
  },
];

const PreventiveAdvisoriesGrid = () => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Preventive Advisories</h3>
        <p className="dash-section-subtitle">Simple steps to reduce disease risk on your farm.</p>
      </div>

      <div className="preventive-4grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
        {prevItems.map((item, idx) => (
          <div key={idx} className="preventive-card" style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '20px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#eaf8ef', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', marginBottom: '12px' }}>
              {item.icon}
            </div>
            <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#102A43', marginBottom: '6px' }}>{item.title}</h4>
            <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.4 }}>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PreventiveAdvisoriesGrid;

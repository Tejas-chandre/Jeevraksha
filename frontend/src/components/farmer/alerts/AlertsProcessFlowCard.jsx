import React from 'react';

const processSteps = [
  { num: '01', title: 'Risk/Event Detected', desc: 'Field officers & lab network record health events.' },
  { num: '02', title: 'Alert Generated', desc: 'Epidemiological engine generates targeted alert.' },
  { num: '03', title: 'Farmer Notified', desc: 'SMS & in-app alerts dispatched to affected blocks.' },
  { num: '04', title: 'Take Action', desc: 'Farmer implements biosecurity & vaccination steps.' },
];

const AlertsProcessFlowCard = () => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">How JeevRaksha Keeps You Informed</h3>
        <p className="dash-section-subtitle">Real-time epidemiological monitoring & notification process.</p>
      </div>

      <div className="alerts-process-4grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {processSteps.map((step, idx) => (
          <div key={step.num} className="process-step-card flex-between" style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '18px' }}>
            <div>
              <span className="step-number-badge" style={{ fontSize: '11px', marginBottom: '8px' }}>{step.num}</span>
              <strong style={{ fontSize: '15px', color: '#102A43', display: 'block', marginBottom: '4px' }}>{step.title}</strong>
              <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.4 }}>{step.desc}</p>
            </div>
            {idx < processSteps.length - 1 && (
              <span style={{ fontSize: '1.2rem', color: '#cbd5e1', marginLeft: '0.5rem' }}>→</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AlertsProcessFlowCard;

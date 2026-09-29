import React from 'react';

const steps = [
  { num: '1', title: 'Manage Info', desc: 'Update personal & farm details' },
  { num: '2', title: 'Preferences', desc: 'Choose notification alerts' },
  { num: '3', title: 'Security', desc: 'Keep account credentials safe' },
  { num: '4', title: 'Stay Connected', desc: 'Get timely livestock updates' },
  { num: '5', title: 'Logout Securely', desc: 'Protect your farm data' },
];

const ProfileProcessFlowCard = () => {
  return (
    <div className="dash-section-wrapper" style={{ marginTop: '32px', marginBottom: '20px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">How Profile & Settings Works</h3>
        <p className="dash-section-subtitle">Manage your account in simple steps.</p>
      </div>

      <div className="profile-process-5grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px' }}>
        {steps.map((step, idx) => (
          <div key={step.num} className="process-step-card flex-between" style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '14px', padding: '14px' }}>
            <div>
              <span className="step-number-badge" style={{ fontSize: '11px', marginBottom: '6px' }}>{step.num}</span>
              <strong style={{ fontSize: '13px', color: '#102A43', display: 'block', marginBottom: '2px' }}>{step.title}</strong>
              <p style={{ fontSize: '11px', color: '#64748b' }}>{step.desc}</p>
            </div>
            {idx < steps.length - 1 && (
              <span style={{ fontSize: '1.1rem', color: '#cbd5e1', marginLeft: '0.4rem' }}>→</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProfileProcessFlowCard;

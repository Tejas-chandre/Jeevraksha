import React from 'react';

const steps = [
  { stepNum: '01', title: 'Select Animal', desc: 'Choose the affected livestock.' },
  { stepNum: '02', title: 'Describe Problem', desc: 'Tell us the symptoms.' },
  { stepNum: '03', title: 'Choose Assistance', desc: 'Farm visit or consultation.' },
  { stepNum: '04', title: 'Submit Request', desc: 'Send the request.' },
  { stepNum: '05', title: 'Get Professional Help', desc: 'Veterinary professional responds.' },
];

const RequestFlowSteps = () => {
  return (
    <div className="health-card-container" style={{ height: '100%' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>How it works</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '20px' }}>Simple step-by-step assistance workflow.</p>

      <div className="vertical-connected-timeline">
        {steps.map((item, idx) => (
          <div key={item.stepNum} className="timeline-node-item">
            <div className="timeline-left-marker">
              <div className="timeline-circle-num-node">{item.stepNum}</div>
              {idx < steps.length - 1 && <div className="timeline-connecting-line"></div>}
            </div>

            <div className="timeline-right-content-card" style={{ marginBottom: '14px', background: '#ffffff', padding: '12px 14px' }}>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>{item.title}</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>{item.desc}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RequestFlowSteps;

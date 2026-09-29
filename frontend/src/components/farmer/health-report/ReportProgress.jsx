import React from 'react';

const steps = [
  { id: 1, title: 'Affected Livestock' },
  { id: 2, title: 'Symptoms' },
  { id: 3, title: 'Details' },
  { id: 4, title: 'Evidence & Location' },
  { id: 5, title: 'Review' },
  { id: 6, title: 'Submit' },
];

const ReportProgress = ({ currentStep, onStepClick }) => {
  return (
    <div className="report-progress-container">
      <div className="progress-steps-row">
        {steps.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <div
              key={step.id}
              className={`progress-step-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => isCompleted && onStepClick(step.id)}
            >
              <div className="step-number-bubble">
                {isCompleted ? '✓' : step.id}
              </div>
              <span className="step-title-text">{step.title}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReportProgress;

import React from 'react';

const steps = [
  { number: 1, id: '01', label: 'Livestock' },
  { number: 2, id: '02', label: 'Death Details' },
  { number: 3, id: '03', label: 'Symptoms' },
  { number: 4, id: '04', label: 'Evidence' },
  { number: 5, id: '05', label: 'Review' },
  { number: 6, id: '06', label: 'Submit' },
];

const MortalityStepProgress = ({ currentStep, onStepClick }) => {
  return (
    <div className="mortality-stepper-card">
      <div className="mortality-stepper-track">
        {steps.map((step, index) => {
          const isCompleted = currentStep > step.number;
          const isActive = currentStep === step.number;
          const showLine = index < steps.length - 1;

          return (
            <React.Fragment key={step.number}>
              <div
                className={`stepper-item ${
                  isCompleted ? 'completed' : ''
                } ${isActive ? 'active' : ''}`}
                onClick={() =>
                  isCompleted && onStepClick && onStepClick(step.number)
                }
                style={{ cursor: isCompleted ? 'pointer' : 'default' }}
              >
                <div className="step-circle">
                  {isCompleted ? '✓' : step.id}
                </div>
                <span className="step-label-text">{step.label}</span>
              </div>

              {showLine && (
                <div
                  className={`stepper-line ${
                    currentStep > step.number ? 'completed' : ''
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default MortalityStepProgress;

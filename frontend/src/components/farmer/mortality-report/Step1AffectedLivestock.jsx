import React from 'react';
import { useNavigate } from 'react-router-dom';

const options = [
  {
    id: 'single',
    title: 'Single Animal',
    desc: 'Report one deceased animal',
    icon: '🐄',
  },
  {
    id: 'multiple',
    title: 'Multiple Animals',
    desc: 'Report multiple deaths across animals',
    icon: '🐄 🐄',
  },
  {
    id: 'herd',
    title: 'Herd / Group',
    desc: 'Report deaths in a herd or poultry flock',
    icon: '🐄 🐄',
  },
];

const Step1AffectedLivestock = ({ formData, updateFormData, onNext }) => {
  const navigate = useNavigate();
  const isOptionSelected = Boolean(formData.affectedType);

  return (
    <div className="mortality-form-card">
      {/* Header */}
      <div className="step-card-header">
        <span className="step-eyebrow-tag">STEP 01</span>
        <h2 className="step-card-title">Who is affected?</h2>
        <p className="step-card-subtitle">
          Select the animal or group where the death occurred.
        </p>
      </div>

      {/* 3 Selectable Cards Grid */}
      <div className="affected-type-cards-grid">
        {options.map((opt) => {
          const isSelected = formData.affectedType === opt.id;
          return (
            <div
              key={opt.id}
              className={`affected-select-card ${isSelected ? 'selected' : ''}`}
              onClick={() => updateFormData({ affectedType: opt.id })}
            >
              <div className="select-card-top">
                <div className="select-icon-box">
                  {opt.icon}
                </div>
                <div className={`select-check-circle ${isSelected ? 'selected' : ''}`}>
                  {isSelected ? '✓' : ''}
                </div>
              </div>
              <div>
                <h3 className="select-card-title">{opt.title}</h3>
                <p className="select-card-desc">{opt.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Why Report Mortality Information Panel */}
      <div className="mortality-info-panel">
        <span className="info-panel-icon">ℹ️</span>
        <div>
          <strong>Why report mortality?</strong>
          <p>
            Early mortality reporting helps identify unusual patterns and supports faster veterinary and disease-surveillance response.
          </p>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="mortality-card-action-bar">
        <button
          type="button"
          className="btn-cancel-report"
          onClick={() => navigate('/farmer/dashboard')}
        >
          Cancel Report
        </button>

        <button
          type="button"
          className="btn-continue-report"
          disabled={!isOptionSelected}
          onClick={onNext}
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

export default Step1AffectedLivestock;

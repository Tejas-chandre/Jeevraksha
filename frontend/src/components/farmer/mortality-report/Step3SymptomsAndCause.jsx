import React from 'react';
import {
  Activity,
  AlertCircle,
  CircleDot,
  Droplets,
  HeartPulse,
  ShieldAlert,
  Thermometer,
  Utensils,
  Wind,
  XCircle,
} from 'lucide-react';
import { MORTALITY_SYMPTOMS } from '../../../data/mortalityData';

const MORTALITY_ICONS = {
  fever: Thermometer,
  appetite: Utensils,
  cough: Wind,
  discharge: Activity,
  diarrhea: Droplets,
  weakness: HeartPulse,
  lesions: CircleDot,
  swelling: CircleDot,
  breathing: Wind,
  vomiting: XCircle,
  bleeding: ShieldAlert,
  other: AlertCircle,
};

const SYMPTOM_DESCRIPTIONS = {
  fever: 'Elevated body temperature',
  appetite: 'Reduced or loss of feed intake',
  cough: 'Persistent coughing or wheezing',
  discharge: 'Nasal or ocular fluid discharge',
  diarrhea: 'Loose, watery or bloody stool',
  weakness: 'Lethargy & low physical energy',
  lesions: 'Rashes, spots or skin sores',
  swelling: 'Localized body swelling',
  breathing: 'Heavy, rapid or laboured breathing',
  vomiting: 'Nausea or vomiting episodes',
  bleeding: 'Internal or external bleeding',
  other: 'Other unlisted symptoms',
};

const Step3SymptomsAndCause = ({ formData, updateFormData, onNext, onBack }) => {
  const selectedSymptoms = formData.symptoms || [];

  const toggleSymptom = (id) => {
    if (selectedSymptoms.includes(id)) {
      updateFormData({ symptoms: selectedSymptoms.filter((s) => s !== id) });
    } else {
      updateFormData({ symptoms: [...selectedSymptoms, id] });
    }
  };

  const removeSymptom = (id, e) => {
    e.stopPropagation();
    updateFormData({ symptoms: selectedSymptoms.filter((s) => s !== id) });
  };

  return (
    <div className="mortality-form-card">
      {/* 1. STEP HEADER */}
      <div className="step-card-header">
        <span className="step-eyebrow-tag">STEP 03</span>
        <h2 className="step-card-title">
          Symptoms Before Death & Probable Cause
        </h2>
        <p className="step-card-subtitle">
          Select any symptoms observed before death and describe your suspected cause.
        </p>
      </div>

      {/* 2. SYMPTOMS SECTION */}
      <div style={{ marginBottom: '24px' }}>
        <h3
          style={{
            fontSize: '1.15rem',
            fontWeight: 800,
            color: '#0F172A',
            margin: '0 0 4px 0',
          }}
        >
          Symptoms Observed Before Death
        </h3>
        <p style={{ fontSize: '0.86rem', color: '#64748B', margin: '0 0 16px 0' }}>
          Select all symptoms observed by you or farm hands.
        </p>

        {/* 4-Column Responsive Cards Grid */}
        <div className="symptoms-cards-grid">
          {MORTALITY_SYMPTOMS.map((sym) => {
            const isSelected = selectedSymptoms.includes(sym.id);
            const descText = SYMPTOM_DESCRIPTIONS[sym.id] || 'Observed symptom';
            const IconComponent = MORTALITY_ICONS[sym.id] || AlertCircle;

            return (
              <div
                key={sym.id}
                tabIndex={0}
                role="checkbox"
                aria-checked={isSelected}
                className={`symptom-interactive-card ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleSymptom(sym.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleSymptom(sym.id);
                  }
                }}
              >
                <div className="symptom-card-top">
                  <div className="symptom-icon-box">
                    <IconComponent size={23} strokeWidth={2.1} />
                  </div>
                  <div
                    className={`symptom-check-circle ${
                      isSelected ? 'selected' : ''
                    }`}
                  >
                    {isSelected ? '✓' : ''}
                  </div>
                </div>

                <div>
                  <h4 className="symptom-card-title">{sym.label}</h4>
                  <p className="symptom-card-desc">{descText}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Other Symptom Description Textarea (if 'other' selected) */}
        {selectedSymptoms.includes('other') && (
          <div
            style={{
              background: '#EFFBF5',
              border: '1px solid #A7F3D0',
              borderRadius: '14px',
              padding: '16px 20px',
              marginTop: '16px',
            }}
          >
            <label
              style={{
                fontSize: '0.86rem',
                fontWeight: 800,
                color: '#047857',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              Describe Other Symptoms
            </label>
            <textarea
              className="cause-textarea-field"
              style={{ minHeight: '90px', background: '#FFFFFF' }}
              rows="2"
              placeholder="Provide details of any other observed symptoms..."
              value={formData.otherSymptomDesc || ''}
              onChange={(e) =>
                updateFormData({ otherSymptomDesc: e.target.value })
              }
            />
          </div>
        )}
      </div>

      {/* 3. SELECTED SYMPTOMS SUMMARY TRAY */}
      <div
        className={`selected-symptoms-tray ${
          selectedSymptoms.length > 0 ? 'active' : ''
        }`}
      >
        {selectedSymptoms.length === 0 ? (
          <span>Select one or more symptoms above.</span>
        ) : (
          <div>
            <div className="summary-panel-header">
              <span className="summary-badge-count">
                {selectedSymptoms.length} symptom
                {selectedSymptoms.length > 1 ? 's' : ''} selected
              </span>
            </div>

            <div className="selected-pills-wrap">
              {selectedSymptoms.map((symId) => {
                const item = MORTALITY_SYMPTOMS.find((s) => s.id === symId);
                if (!item) return null;
                const ItemIcon = MORTALITY_ICONS[symId] || AlertCircle;

                return (
                  <span key={symId} className="symptom-pill">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <ItemIcon size={14} strokeWidth={2.1} /> {item.label}
                    </span>
                    <button
                      type="button"
                      className="pill-remove-btn"
                      onClick={(e) => removeSymptom(symId, e)}
                      title={`Remove ${item.label}`}
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 4. PROBABLE CAUSE SECTION */}
      <div className="probable-cause-card-section">
        <div className="cause-section-header">
          <h3 className="cause-section-title">Probable Cause</h3>
          <span className="observation-badge">FARMER'S OBSERVATION ONLY</span>
        </div>

        <p className="cause-helper-text">
          <span>ℹ️</span>
          <span>
            Do not worry if the cause is unknown. A veterinarian or diagnostic laboratory will assess and confirm the cause later.
          </span>
        </p>

        <div style={{ marginTop: '12px' }}>
          <label
            style={{
              fontSize: '0.84rem',
              fontWeight: 800,
              color: '#0F172A',
              display: 'block',
              marginBottom: '6px',
            }}
          >
            Suspected / Observed Cause
          </label>
          <textarea
            className="cause-textarea-field"
            rows="4"
            placeholder="e.g. Sudden weakness after grazing, suspected bloat, or unknown cause..."
            value={formData.probableCause || ''}
            onChange={(e) =>
              updateFormData({ probableCause: e.target.value })
            }
          />
        </div>
      </div>

      {/* 5. DIAGNOSIS INFO CALLOUT */}
      <div className="diagnosis-info-callout">
        <span className="callout-icon">ℹ️</span>
        <div>
          <strong>Important</strong>
          <p>
            Your observation is only an initial field report. Final diagnosis should be confirmed by a veterinarian or diagnostic laboratory.
          </p>
        </div>
      </div>

      {/* 6. EMBEDDED ACTION FOOTER */}
      <div className="mortality-card-action-bar">
        <button
          type="button"
          className="btn-cancel-report"
          onClick={onBack}
        >
          ← Back
        </button>

        <button
          type="button"
          className="btn-continue-report"
          onClick={onNext}
        >
          Continue to Evidence →
        </button>
      </div>
    </div>
  );
};

export default Step3SymptomsAndCause;

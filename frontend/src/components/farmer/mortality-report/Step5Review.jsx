import React, { useState } from 'react';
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

const Step5Review = ({
  formData,
  updateFormData,
  onEditStep,
  onSubmit,
  isSubmitting,
  submissionError,
  onBack,
}) => {
  const [validationError, setValidationError] = useState(null);

  const getSymptomItems = () => {
    if (!formData.symptoms || formData.symptoms.length === 0) return [];
    return formData.symptoms
      .map((id) => MORTALITY_SYMPTOMS.find((s) => s.id === id))
      .filter(Boolean);
  };

  const selectedSymptomList = getSymptomItems();

  const isConfirmed = Boolean(formData.confirmedAccurate);

  const handleFinalSubmit = () => {
    setValidationError(null);

    if (!isConfirmed) {
      setValidationError('Please confirm that the information provided is accurate by checking the confirmation box.');
      return;
    }

    if (!formData.dateOfDeath) {
      setValidationError('Please specify the date of death before submitting.');
      return;
    }

    if (onSubmit) {
      onSubmit();
    }
  };

  const scopeLabel =
    formData.affectedType === 'single'
      ? 'Single Animal'
      : formData.affectedType === 'multiple'
      ? 'Multiple Animals'
      : 'Herd / Group';

  const species = formData.species || 'Cattle';
  const animalId = formData.selectedAnimalId || 'N/A';
  const tagId = formData.selectedAnimalTag || 'N/A';

  const evidenceFiles = formData.evidenceFiles || [];

  return (
    <div className="mortality-form-card">
      {/* 1. STEP HEADER */}
      <div className="step-card-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span className="step-eyebrow-tag">STEP 05</span>
            <h2 className="step-card-title">Review & Submit Report</h2>
          </div>
          <span className="observation-badge" style={{ background: '#FFFBEB', color: '#B45309', borderColor: '#FDE68A' }}>
            DRAFT • READY FOR REVIEW
          </span>
        </div>
        <p className="step-card-subtitle">
          Review all information before submitting the mortality report to JeevRaksha.
        </p>
      </div>

      {/* ERROR DISPLAY BANNERS */}
      {(validationError || submissionError) && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <span style={{ fontSize: '1.2rem', color: '#B91C1C' }}>⚠️</span>
          <div>
            <strong style={{ color: '#991B1B', fontSize: '0.9rem', display: 'block', marginBottom: '2px' }}>
              Submission Error
            </strong>
            <p style={{ color: '#7F1D1D', fontSize: '0.84rem', margin: 0 }}>
              {validationError || submissionError}
            </p>
          </div>
        </div>
      )}

      {/* 2. CASE HERO SUMMARY CARD */}
      <div className="review-case-hero-card">
        <div>
          <h3 className="hero-title">
            <span>🐄</span> Mortality Case Report
          </h3>
          <p className="hero-sub">
            {species} • {scopeLabel} • Report contains {formData.numberOfDeaths || 1} affected animal(s)
          </p>
        </div>
        <span className="draft-badge">
          {isConfirmed ? '✓ CONFIRMED' : 'PENDING CONFIRMATION'}
        </span>
      </div>

      {/* 3. 2-COLUMN REVIEW GRID */}
      <div className="review-2col-grid">
        {/* CARD 1: AFFECTED LIVESTOCK */}
        <div className="review-section-card">
          <div className="card-head">
            <h4><span>🐄</span> Affected Livestock</h4>
            <button
              type="button"
              className="btn-edit-section-link"
              onClick={() => onEditStep(1)}
            >
              Edit →
            </button>
          </div>

          <div className="review-fields-table">
            <div className="review-field-row">
              <span className="lbl">Scope</span>
              <span className="val">{scopeLabel}</span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Animal ID</span>
              <span className="val" style={{ fontFamily: 'monospace' }}>
                {animalId}
              </span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Tag ID</span>
              <span className="val" style={{ color: '#047857' }}>
                {tagId}
              </span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Species</span>
              <span className="val">{species}</span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Breed</span>
              <span className="val">{formData.breed || 'Not specified'}</span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Gender</span>
              <span className="val">{formData.gender || 'Female'}</span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Age</span>
              <span className="val">{formData.age || 'Not specified'}</span>
            </div>
          </div>
        </div>

        {/* CARD 2: DEATH DETAILS */}
        <div className="review-section-card">
          <div className="card-head">
            <h4><span>🕒</span> Death Details</h4>
            <button
              type="button"
              className="btn-edit-section-link"
              onClick={() => onEditStep(2)}
            >
              Edit →
            </button>
          </div>

          <div className="review-fields-table">
            <div className="review-field-row">
              <span className="lbl">Date of Death</span>
              <span className="val">{formData.dateOfDeath || 'N/A'}</span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Time of Death</span>
              <span className="val">
                {formData.isTimeUnknown
                  ? 'Approximate Time'
                  : formData.timeOfDeath || 'N/A'}
              </span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Location</span>
              <span className="val">
                {[formData.locationArea, formData.village, formData.district]
                  .filter(Boolean)
                  .join(', ') || 'Farm Shed'}
              </span>
            </div>
            <div className="review-field-row">
              <span className="lbl">Number of Deaths</span>
              <span className="val red">{formData.numberOfDeaths || 1}</span>
            </div>
          </div>
        </div>

        {/* CARD 3: SYMPTOMS & CAUSE */}
        <div className="review-section-card">
          <div className="card-head">
            <h4><span>🩺</span> Symptoms & Cause</h4>
            <button
              type="button"
              className="btn-edit-section-link"
              onClick={() => onEditStep(3)}
            >
              Edit →
            </button>
          </div>

          <div className="review-fields-table">
            <div style={{ marginBottom: '10px' }}>
              <span className="lbl" style={{ fontSize: '0.82rem', display: 'block', marginBottom: '6px' }}>
                Symptoms Observed:
              </span>
              {selectedSymptomList.length === 0 ? (
                <span className="val" style={{ color: '#64748B' }}>
                  No symptoms selected
                </span>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedSymptomList.map((sym) => {
                    const IconComp = MORTALITY_ICONS[sym.id] || AlertCircle;
                    return (
                      <span
                        key={sym.id}
                        className="symptom-pill"
                        style={{
                          fontSize: '0.76rem',
                          padding: '3px 10px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <IconComp size={13} strokeWidth={2.1} /> {sym.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="review-field-row" style={{ borderTop: '1px solid #F1F7F4', paddingTop: '8px' }}>
              <span className="lbl">Suspected Cause</span>
              <span className="val">
                {formData.probableCause || 'Farmer observation (Unspecified)'}
              </span>
            </div>
          </div>
        </div>

        {/* CARD 4: EVIDENCE */}
        <div className="review-section-card">
          <div className="card-head">
            <h4><span>📷</span> Photo / Video Evidence</h4>
            <button
              type="button"
              className="btn-edit-section-link"
              onClick={() => onEditStep(4)}
            >
              Edit →
            </button>
          </div>

          <div className="review-fields-table">
            <div className="review-field-row">
              <span className="lbl">Attached Evidence</span>
              <span className="val">
                {evidenceFiles.length > 0
                  ? `${evidenceFiles.length} file(s) attached`
                  : 'No evidence attached'}
              </span>
            </div>

            {evidenceFiles.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                {evidenceFiles.map((file, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.75rem',
                      background: '#F1F5F9',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      color: '#475569',
                      fontWeight: 600,
                    }}
                  >
                    {file.type === 'video' ? '🎥' : '🖼️'} {file.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. CONFIRMATION CHECKBOX BLOCK */}
      <div
        className={`confirmation-card-block ${isConfirmed ? 'checked' : ''}`}
        onClick={(e) => {
          if (e.target.tagName !== 'INPUT') {
            updateFormData({ confirmedAccurate: !isConfirmed });
          }
        }}
        style={{ cursor: 'pointer' }}
      >
        <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <input
            type="checkbox"
            checked={isConfirmed}
            onChange={(e) =>
              updateFormData({ confirmedAccurate: e.target.checked })
            }
          />
          <span>
            I confirm that the information provided in this mortality report is accurate to the best of my knowledge and can be submitted to JeevRaksha disease surveillance.
          </span>
        </label>
      </div>

      {/* 5. ACTION FOOTER */}
      <div className="mortality-card-action-bar">
        <button
          type="button"
          className="btn-cancel-report"
          onClick={onBack}
        >
          ← Back to Evidence
        </button>

        <button
          type="button"
          className="btn-continue-report"
          disabled={!isConfirmed || isSubmitting}
          onClick={handleFinalSubmit}
        >
          {isSubmitting ? '⏳ Submitting Mortality Report...' : '🚨 Submit Mortality Report →'}
        </button>
      </div>
    </div>
  );
};

export default Step5Review;

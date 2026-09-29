import React from 'react';
import { useNavigate } from 'react-router-dom';

const MortalitySuccessScreen = ({ reportId, syncState = 'SYNCED', formData, onReportAnother }) => {
  const navigate = useNavigate();
  const submittedTime = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const pendingSync = syncState === 'PENDING';
  const displayId = pendingSync ? 'Pending server synchronization' : reportId;
  const animalScopeText =
    formData.selectedAnimalTag ||
    formData.selectedAnimalId ||
    `${formData.numberOfDeaths || 1} Deceased ${formData.species || 'Cattle'}`;

  return (
    <div className="mortality-success-card">
      {/* SUCCESS ICON */}
      <div className="success-icon-circle">✓</div>

      {/* HEADER */}
      <h2 className="success-title">{pendingSync ? 'Mortality Report Saved Offline' : 'Report Submitted Successfully'}</h2>
      <p className="success-sub">
        {pendingSync
          ? 'Your report is queued safely on this device and will receive an official JR Case ID after synchronization.'
          : 'Your mortality report has been securely submitted to the JeevRaksha disease surveillance system.'}
      </p>

      {/* META REFERENCE CARD */}
      <div className="success-meta-card">
        <div className="success-meta-cell">
          <label>Canonical Case ID</label>
          <strong className="green">{displayId}</strong>
        </div>

        <div className="success-meta-cell">
          <label>Status</label>
          <strong style={{ color: '#047857', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.6rem' }}>●</span> {pendingSync ? 'Pending Sync' : 'Submitted'}
          </strong>
        </div>

        <div className="success-meta-cell">
          <label>Submitted On</label>
          <strong>{submittedTime}</strong>
        </div>

        <div className="success-meta-cell">
          <label>Deceased Animal / Scope</label>
          <strong>{animalScopeText}</strong>
        </div>
      </div>

      {/* NEXT STEPS INFO BOX */}
      <div className="mortality-info-panel" style={{ textAlign: 'left', marginBottom: '28px' }}>
        <span className="info-panel-icon">ℹ️</span>
        <div>
          <strong>Next Steps</strong>
          <p>
            JeevRaksha disease surveillance system will assess the report. If an unusual mortality cluster or disease outbreak is suspected, a local veterinary officer will contact you for clinical follow-up.
          </p>
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="success-actions-row">
        <button
          type="button"
          className="btn-continue-report"
          onClick={onReportAnother}
        >
          + Report Another Mortality
        </button>

        <button
          type="button"
          className="btn-cancel-report"
          onClick={() => navigate('/farmer/health-records')}
        >
          View Health Records
        </button>

        <button
          type="button"
          className="btn-cancel-report"
          onClick={() => navigate('/farmer/livestock')}
        >
          Back to My Livestock
        </button>
      </div>
    </div>
  );
};

export default MortalitySuccessScreen;

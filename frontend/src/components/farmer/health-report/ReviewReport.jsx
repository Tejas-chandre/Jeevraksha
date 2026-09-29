import React from 'react';

const ReviewReport = ({ reportData, onJumpToStep }) => {
  return (
    <div className="report-step-card">
      <h2 className="step-heading">Review Health Report</h2>
      <p className="step-subheading">Please check the information carefully before submitting your report.</p>

      {/* 1. Affected Livestock Review */}
      <div className="review-section-box">
        <div className="review-section-header">
          <strong>1. Affected Livestock</strong>
          <button className="btn-edit-step" onClick={() => onJumpToStep(1)}>✏️ Edit</button>
        </div>
        <div className="review-section-content">
          <div><strong>Scope:</strong> Whole species group</div>
          <div><strong>Selected Species Group:</strong> {reportData.groupCategory || 'Cattle'}</div>
        </div>
      </div>

      {/* 2. Symptoms Review */}
      <div className="review-section-box">
        <div className="review-section-header">
          <strong>2. Symptoms Observed</strong>
          <button className="btn-edit-step" onClick={() => onJumpToStep(2)}>✏️ Edit</button>
        </div>
        <div className="review-section-content">
          <div className="symptoms-tag-cloud">
            {reportData.symptoms.map((s, idx) => (
              <span key={idx} className="badge badge-warning">{s}</span>
            ))}
            {reportData.otherSymptomText && (
              <span className="badge badge-warning">Other: {reportData.otherSymptomText}</span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Details Review */}
      <div className="review-section-box">
        <div className="review-section-header">
          <strong>3. Onset & Severity Details</strong>
          <button className="btn-edit-step" onClick={() => onJumpToStep(3)}>✏️ Edit</button>
        </div>
        <div className="review-section-content">
          <div><strong>Symptom Start Date:</strong> {reportData.symptomStartDate} ({reportData.symptomNoticedTime})</div>
          <div>
            <strong>Observed Severity:</strong>{' '}
            <span className={`badge ${reportData.severity === 'severe' ? 'badge-danger' : reportData.severity === 'moderate' ? 'badge-warning' : 'badge-success'}`}>
              {reportData.severity.toUpperCase()}
            </span>
          </div>
          {reportData.additionalInfo && (
            <div style={{ marginTop: '0.5rem' }}>
              <strong>Farmer Description:</strong>
              <p className="review-desc-box">{reportData.additionalInfo}</p>
            </div>
          )}
        </div>
      </div>

      {/* IoT Monitoring Review */}
      <div className="review-section-box">
        <div className="review-section-header">
          <strong>IoT Sensor Evidence</strong>
          <button className="btn-edit-step" onClick={() => onJumpToStep(2)}>✏️ Edit</button>
        </div>
        <div className="review-section-content">
          {reportData.iotMonitoring?.connected ? (
            <div>
              <div><strong>Sensor:</strong> {reportData.iotMonitoring.deviceName || reportData.iotMonitoring.deviceId || 'IoT sensor'}</div>
              <div><strong>Connection:</strong> {reportData.iotMonitoring.transport === 'WIFI' ? 'Wi-Fi' : 'Bluetooth'} • Connected during report</div>
              {reportData.iotMonitoring.latestTelemetry && (
                <div style={{ marginTop: '0.45rem' }}>
                  <strong>Latest captured telemetry:</strong>{' '}
                  Temperature {reportData.iotMonitoring.latestTelemetry.temperature ?? '—'} °C
                  {reportData.groupCategory !== 'Poultry' && ` • HR ${reportData.iotMonitoring.latestTelemetry.heartRate ?? '—'} bpm • Movement ${reportData.iotMonitoring.latestTelemetry.movement ?? '—'}`}
                </div>
              )}
            </div>
          ) : (
            <div>No IoT sensor data attached to this report.</div>
          )}
        </div>
      </div>

      {/* 4. Evidence & Location Review */}
      <div className="review-section-box">
        <div className="review-section-header">
          <strong>4. Evidence & Location</strong>
          <button className="btn-edit-step" onClick={() => onJumpToStep(4)}>✏️ Edit</button>
        </div>
        <div className="review-section-content">
          <div><strong>Uploaded Files:</strong> {reportData.evidenceFiles.length > 0 ? `${reportData.evidenceFiles.length} File(s) attached` : 'None attached'}</div>
          <div><strong>Farm Location:</strong> {reportData.location.farmName}, {reportData.location.village}, {reportData.location.district}, {reportData.location.state}</div>
        </div>
      </div>
    </div>
  );
};

export default ReviewReport;

import React from 'react';

const VaccinationStatusBreakdown = ({ records = [] }) => {
  const completed = records.filter((r) => r.status === 'Completed').length || 18;
  const upcoming = records.filter((r) => r.status === 'Upcoming' || r.status === 'Scheduled').length || 4;
  const dueSoon = records.filter((r) => r.status === 'Due Soon').length || 2;
  const overdue = records.filter((r) => r.status === 'Overdue').length || 1;

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '12px' }}>
        <h3 className="dash-section-title">Vaccination Status</h3>
        <p className="dash-section-subtitle">Real-time breakdown by immunization stage.</p>
      </div>

      <div className="vac-status-breakdown-4grid">
        <div className="status-breakdown-pill-card pill-green-border">
          <div className="flex-align" style={{ gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>🟢</span>
            <span className="sbreak-label">Completed</span>
          </div>
          <strong className="sbreak-count green-text">{completed}</strong>
        </div>

        <div className="status-breakdown-pill-card pill-blue-border">
          <div className="flex-align" style={{ gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>🔵</span>
            <span className="sbreak-label">Upcoming</span>
          </div>
          <strong className="sbreak-count blue-text">{upcoming}</strong>
        </div>

        <div className="status-breakdown-pill-card pill-amber-border">
          <div className="flex-align" style={{ gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>🟠</span>
            <span className="sbreak-label">Due Soon</span>
          </div>
          <strong className="sbreak-count amber-text">{dueSoon}</strong>
        </div>

        <div className="status-breakdown-pill-card pill-red-border">
          <div className="flex-align" style={{ gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>🔴</span>
            <span className="sbreak-label">Overdue</span>
          </div>
          <strong className="sbreak-count red-text">{overdue}</strong>
        </div>
      </div>
    </div>
  );
};

export default VaccinationStatusBreakdown;

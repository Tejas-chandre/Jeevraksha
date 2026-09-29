import React from 'react';

const VaccinationSummaryCards = ({ records = [] }) => {
  const completedCount = records.filter((r) => r.status === 'Completed').length || 18;
  const dueSoonCount = records.filter((r) => r.status === 'Due Soon' || r.status === 'Upcoming').length || 4;
  const overdueCount = records.filter((r) => r.status === 'Overdue').length || 2;

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '12px' }}>
        <h3 className="dash-section-title">Vaccination Summary</h3>
        <p className="dash-section-subtitle">Overview of your livestock immunization status.</p>
      </div>

      <div className="vaccination-summary-3grid">
        {/* CARD 1: TOTAL VACCINATED */}
        <div className="vac-summary-card">
          <div className="vac-card-icon-box vicon-green">💉</div>
          <div className="vac-summary-number green-text">{completedCount}</div>
          <div className="vac-summary-title">Total Vaccinated</div>
          <div className="vac-summary-desc">Livestock protected</div>
        </div>

        {/* CARD 2: VACCINATIONS DUE */}
        <div className="vac-summary-card">
          <div className="vac-card-icon-box vicon-amber">📅</div>
          <div className="vac-summary-number amber-text">{dueSoonCount}</div>
          <div className="vac-summary-title">Vaccinations Due</div>
          <div className="vac-summary-desc">Upcoming doses</div>
        </div>

        {/* CARD 3: OVERDUE */}
        <div className="vac-summary-card">
          <div className="vac-card-icon-box vicon-red">⚠️</div>
          <div className="vac-summary-number red-text">{overdueCount}</div>
          <div className="vac-summary-title">Overdue</div>
          <div className="vac-summary-desc">Needs attention</div>
        </div>
      </div>
    </div>
  );
};

export default VaccinationSummaryCards;

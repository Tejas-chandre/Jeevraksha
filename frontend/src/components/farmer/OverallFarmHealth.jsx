import React from 'react';

const OverallFarmHealth = ({ overallHealth, herdHealth }) => {
  const status = overallHealth?.status || 'NORMAL';
  const healthyCount = herdHealth?.healthy || 19;
  const treatmentCount = herdHealth?.treatment || 3;
  const issueCount = herdHealth?.highRisk || 1;
  const vaxCount = 2;
  const total = healthyCount + treatmentCount + issueCount + vaxCount;
  const healthyPct = Math.round((healthyCount / (total || 1)) * 100);

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Farm Health Status</h3>
        <p className="dash-section-subtitle">Overall farm health condition and clinical breakdown.</p>
      </div>

      {/* OVERALL FARM HEALTH MAIN CARD */}
      <div className="overall-farm-health-card-main">
        <div className="overall-health-card-header flex-between">
          <div className="flex-align" style={{ gap: '0.6rem' }}>
            <span className="health-heart-icon">❤️</span>
            <h4 className="overall-health-card-title">Overall Farm Health</h4>
          </div>
          <span className="status-pill-badge badge-normal">● {status}</span>
        </div>

        <p className="overall-health-card-desc">
          {overallHealth?.message || 'Your farm is currently in a stable health condition.'}
        </p>

        <div className="overall-health-score-container">
          <div className="score-header flex-between">
            <span className="score-label">Health Index Score</span>
            <strong className="score-num">{healthyPct}% Healthy</strong>
          </div>
          <div className="score-progress-bar">
            <div className="score-fill-bar" style={{ width: `${healthyPct}%` }}></div>
          </div>
        </div>

        {/* 4 COMPACT HEALTH BREAKDOWN CARDS */}
        <div className="health-breakdown-compact-grid">
          <div className="hbreak-card hbreak-green flex-align">
            <span className="hbreak-dot">🟢</span>
            <div className="hbreak-info">
              <strong className="hbreak-val">{healthyCount}</strong>
              <span className="hbreak-lbl">Healthy</span>
            </div>
          </div>

          <div className="hbreak-card hbreak-orange flex-align">
            <span className="hbreak-dot">🟡</span>
            <div className="hbreak-info">
              <strong className="hbreak-val">{treatmentCount}</strong>
              <span className="hbreak-lbl">Under Treatment</span>
            </div>
          </div>

          <div className="hbreak-card hbreak-red flex-align">
            <span className="hbreak-dot">🔴</span>
            <div className="hbreak-info">
              <strong className="hbreak-val">{issueCount}</strong>
              <span className="hbreak-lbl">Health Issues</span>
            </div>
          </div>

          <div className="hbreak-card hbreak-blue flex-align">
            <span className="hbreak-dot">💉</span>
            <div className="hbreak-info">
              <strong className="hbreak-val">{vaxCount}</strong>
              <span className="hbreak-lbl">Vaccinations Due</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverallFarmHealth;

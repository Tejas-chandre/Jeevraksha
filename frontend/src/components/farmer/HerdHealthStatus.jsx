import React from 'react';

const HerdHealthStatus = ({ herdHealth, totalLivestock = 128 }) => {
  const healthy = herdHealth.healthy || 105;
  const observation = herdHealth.observation || 10;
  const treatment = herdHealth.treatment || 8;
  const highRisk = herdHealth.highRisk || 5;

  const healthyPct = Math.round((healthy / totalLivestock) * 100);
  const observationPct = Math.round((observation / totalLivestock) * 100);
  const treatmentPct = Math.round((treatment / totalLivestock) * 100);
  const riskPct = Math.round((highRisk / totalLivestock) * 100);

  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Herd Health Status</h3>
          <p className="section-sub">Real-time health breakdown across all registered animals</p>
        </div>
      </div>

      <div className="herd-health-cards-grid">
        <div className="herd-stat-card green">
          <div className="stat-top">
            <span className="stat-icon">🟢</span>
            <span className="stat-num">{healthy}</span>
          </div>
          <span className="stat-lbl">Healthy</span>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill green" style={{ width: `${healthyPct}%` }}></div>
          </div>
          <span className="stat-pct">{healthyPct}% of Herd</span>
        </div>

        <div className="herd-stat-card blue">
          <div className="stat-top">
            <span className="stat-icon">🔵</span>
            <span className="stat-num">{observation}</span>
          </div>
          <span className="stat-lbl">Under Observation</span>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill blue" style={{ width: `${observationPct}%` }}></div>
          </div>
          <span className="stat-pct">{observationPct}% of Herd</span>
        </div>

        <div className="herd-stat-card orange">
          <div className="stat-top">
            <span className="stat-icon">🟡</span>
            <span className="stat-num">{treatment}</span>
          </div>
          <span className="stat-lbl">Under Treatment</span>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill orange" style={{ width: `${treatmentPct}%` }}></div>
          </div>
          <span className="stat-pct">{treatmentPct}% of Herd</span>
        </div>

        <div className="herd-stat-card red">
          <div className="stat-top">
            <span className="stat-icon">🔴</span>
            <span className="stat-num">{highRisk}</span>
          </div>
          <span className="stat-lbl">High Risk</span>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill red" style={{ width: `${riskPct}%` }}></div>
          </div>
          <span className="stat-pct">{riskPct}% of Herd</span>
        </div>
      </div>
    </div>
  );
};

export default HerdHealthStatus;

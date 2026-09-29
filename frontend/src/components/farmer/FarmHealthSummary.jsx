import React from 'react';

const FarmHealthSummary = ({ livestockList = [] }) => {
  const recentCases = livestockList.filter(a => a.healthStatus === 'Under Treatment' || a.healthStatus === 'Needs Attention').length;
  const recovered = livestockList.filter(a => a.healthStatus === 'Healthy' && a.healthHistory && a.healthHistory.length > 0).length;
  const deceased = livestockList.filter(a => a.healthStatus === 'Deceased').length;

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Farm Health Summary</h3>
        <p className="dash-section-subtitle">Overview of active cases, recovery, and mortality status.</p>
      </div>

      <div className="health-summary-3col-grid">
        {/* RECENT CASES */}
        <div className="summary-metric-card metric-orange">
          <div className="metric-header flex-between">
            <span className="metric-label">ACTIVE CASES</span>
            <span className="metric-icon">📋</span>
          </div>
          <div className="metric-value">{recentCases}</div>
          <div className="metric-sub">Health cases under review</div>
        </div>

        {/* RECOVERED */}
        <div className="summary-metric-card metric-green">
          <div className="metric-header flex-between">
            <span className="metric-label">RECOVERED</span>
            <span className="metric-icon">💚</span>
          </div>
          <div className="metric-value">{recovered}</div>
          <div className="metric-sub">Animals recovered</div>
        </div>

        {/* MORTALITY */}
        <div className="summary-metric-card metric-dark">
          <div className="metric-header flex-between">
            <span className="metric-label">MORTALITY</span>
            <span className="metric-icon">🕊️</span>
          </div>
          <div className="metric-value">{deceased}</div>
          <div className="metric-sub">Deceased logs recorded</div>
        </div>
      </div>
    </div>
  );
};

export default FarmHealthSummary;

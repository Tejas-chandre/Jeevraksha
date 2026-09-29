import React from 'react';

const LivestockSummaryCard = ({ livestockList = [] }) => {
  const totalCount = livestockList.length;

  const healthyCount = livestockList.filter(
    (item) => item.healthStatus === 'Healthy'
  ).length;

  const treatmentCount = livestockList.filter(
    (item) => item.healthStatus === 'Under Treatment' || item.healthStatus === 'Under Observation'
  ).length;

  const issueCount = livestockList.filter(
    (item) => item.healthStatus === 'High Risk' || item.healthStatus === 'Needs Attention'
  ).length;

  return (
    <div className="livestock-kpi-cards-grid">
      <div className="livestock-kpi-card kpi-total">
        <div className="kpi-card-header flex-between">
          <span className="kpi-icon-circle kpi-bg-green">🐄</span>
          <span className="kpi-tag-badge">Total Herd</span>
        </div>
        <div className="kpi-card-body">
          <span className="kpi-card-number">{totalCount}</span>
          <h4 className="kpi-card-title">Total Livestock</h4>
          <p className="kpi-card-desc">Registered Animals & Birds</p>
        </div>
      </div>

      <div className="livestock-kpi-card kpi-healthy">
        <div className="kpi-card-header flex-between">
          <span className="kpi-icon-circle kpi-bg-success">🟢</span>
          <span className="kpi-tag-badge status-tag-green">Normal Vitals</span>
        </div>
        <div className="kpi-card-body">
          <span className="kpi-card-number green-num">{healthyCount}</span>
          <h4 className="kpi-card-title">Healthy</h4>
          <p className="kpi-card-desc">Currently Healthy</p>
        </div>
      </div>

      <div className="livestock-kpi-card kpi-treatment">
        <div className="kpi-card-header flex-between">
          <span className="kpi-icon-circle kpi-bg-warning">🟡</span>
          <span className="kpi-tag-badge status-tag-yellow">Clinical Care</span>
        </div>
        <div className="kpi-card-body">
          <span className="kpi-card-number yellow-num">{treatmentCount}</span>
          <h4 className="kpi-card-title">Under Treatment</h4>
          <p className="kpi-card-desc">Active Treatment</p>
        </div>
      </div>

      <div className="livestock-kpi-card kpi-issues">
        <div className="kpi-card-header flex-between">
          <span className="kpi-icon-circle kpi-bg-danger">🔴</span>
          <span className="kpi-tag-badge status-tag-red">Urgent Action</span>
        </div>
        <div className="kpi-card-body">
          <span className="kpi-card-number red-num">{issueCount}</span>
          <h4 className="kpi-card-title">Health Issues</h4>
          <p className="kpi-card-desc">Needs Attention</p>
        </div>
      </div>
    </div>
  );
};

export default LivestockSummaryCard;

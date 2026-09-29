import React from 'react';
import { useNavigate } from 'react-router-dom';

const MortalitySummary = ({ data }) => {
  const navigate = useNavigate();

  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Mortality Summary</h3>
          <p className="section-sub">Monthly death statistics and mortality trends</p>
        </div>
        <button
          className="btn-view-all"
          onClick={() => navigate('/farmer/mortality-report')}
        >
          View Mortality Records →
        </button>
      </div>

      <div className="mortality-cards-wrapper">
        <div className="mortality-box">
          <span className="mort-num">{data.recentDeaths || 2}</span>
          <span className="mort-lbl">Recent Deaths</span>
        </div>

        <div className="mortality-box">
          <span className="mort-num">{data.currentMonth || 2}</span>
          <span className="mort-lbl">Current Month</span>
        </div>

        <div className="mortality-box">
          <span className="mort-num">{data.previousMonth || 3}</span>
          <span className="mort-lbl">Previous Month</span>
        </div>

        <div className="mortality-box trend-box">
          <span className="mort-trend-icon">📉</span>
          <span className="mort-trend-val">↓ {data.trend || 'Improving'}</span>
          <span className="mort-lbl">Mortality Trend</span>
        </div>
      </div>
    </div>
  );
};

export default MortalitySummary;

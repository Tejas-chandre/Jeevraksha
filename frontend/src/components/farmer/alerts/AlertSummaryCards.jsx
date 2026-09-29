import React from 'react';

const AlertSummaryCards = ({ summary }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Alert Summary</h3>
        <p className="dash-section-subtitle">Overview of important notifications for your farm.</p>
      </div>

      <div className="alert-summary-4grid">
        {/* CARD 1: HIGH PRIORITY */}
        <div className="asummary-card border-red-accent">
          <div className="flex-between" style={{ marginBottom: '8px' }}>
            <span className="asummary-icon-circle bg-red-soft">🔴</span>
            <span className="asummary-count-val color-red-dark">{summary.highPriority}</span>
          </div>
          <h4 className="asummary-title">High Priority</h4>
          <p className="asummary-sub">Requires attention</p>
        </div>

        {/* CARD 2: MEDIUM PRIORITY */}
        <div className="asummary-card border-orange-accent">
          <div className="flex-between" style={{ marginBottom: '8px' }}>
            <span className="asummary-icon-circle bg-orange-soft">🟠</span>
            <span className="asummary-count-val color-orange-dark">{summary.mediumPriority}</span>
          </div>
          <h4 className="asummary-title">Medium Priority</h4>
          <p className="asummary-sub">Monitor closely</p>
        </div>

        {/* CARD 3: GENERAL ADVISORIES */}
        <div className="asummary-card border-blue-accent">
          <div className="flex-between" style={{ marginBottom: '8px' }}>
            <span className="asummary-icon-circle bg-blue-soft">🔵</span>
            <span className="asummary-count-val color-blue-dark">{summary.generalAdvisories}</span>
          </div>
          <h4 className="asummary-title">General Advisories</h4>
          <p className="asummary-sub">Helpful information</p>
        </div>

        {/* CARD 4: UNREAD ALERTS */}
        <div className="asummary-card border-green-accent">
          <div className="flex-between" style={{ marginBottom: '8px' }}>
            <span className="asummary-icon-circle bg-green-soft">🔔</span>
            <span className="asummary-count-val color-green-dark">{summary.unreadAlerts}</span>
          </div>
          <h4 className="asummary-title">Unread Alerts</h4>
          <p className="asummary-sub">New notifications</p>
        </div>
      </div>
    </div>
  );
};

export default AlertSummaryCards;

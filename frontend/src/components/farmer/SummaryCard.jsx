import React from 'react';

const SummaryCard = ({
  icon,
  title,
  count,
  subtitle,
  footerText,
  progress,
  badgeText,
  variant = 'default',
}) => {
  return (
    <div className={`dash-summary-card card-variant-${variant}`}>
      <div className="summary-card-top flex-between">
        <div className={`summary-icon-container icon-${variant}`}>{icon}</div>
        {badgeText && <span className={`summary-badge badge-${variant}`}>{badgeText}</span>}
      </div>

      <div className="summary-card-main">
        <div className="summary-count-number">{count}</div>
        <h4 className="summary-title-text">{title}</h4>
        {subtitle && <p className="summary-subtitle-text">{subtitle}</p>}
      </div>

      {progress !== undefined && (
        <div className="summary-progress-wrapper">
          <div className="summary-progress-bar">
            <div className="summary-progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
      )}

      {footerText && (
        <div className="summary-card-footer">
          <span>{footerText}</span>
        </div>
      )}
    </div>
  );
};

export default SummaryCard;

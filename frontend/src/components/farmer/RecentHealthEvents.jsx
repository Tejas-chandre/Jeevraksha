import React from 'react';
import { useNavigate } from 'react-router-dom';

const defaultEvents = [
  {
    icon: '🩺',
    type: 'Health Issue',
    target: 'Cattle #A102',
    desc: 'Respiratory symptoms reported',
    time: 'Today',
    badgeClass: 'badge-warning',
  },
  {
    icon: '💉',
    type: 'Vaccination',
    target: 'Buffalo #B204',
    desc: 'FMD vaccination completed',
    time: 'Yesterday',
    badgeClass: 'badge-success',
  },
  {
    icon: '👨‍⚕️',
    type: 'Veterinary Visit',
    target: 'Goat #G103',
    desc: 'Routine health examination',
    time: '22 Aug 2026',
    badgeClass: 'badge-info',
  },
  {
    icon: '📋',
    type: 'Mortality Report',
    target: 'Cattle #A101',
    desc: 'Death reported',
    time: '20 Aug 2026',
    badgeClass: 'badge-danger',
  },
];

const RecentHealthEvents = ({ events }) => {
  const navigate = useNavigate();
  const listToRender = (events && events.length > 0) ? events : defaultEvents;

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Recent Farm Activity</h3>
          <p className="dash-section-subtitle">Latest events across your farm.</p>
        </div>
        <button
          type="button"
          className="btn-link-action"
          onClick={() => navigate('/farmer/health-records')}
        >
          View Health Records →
        </button>
      </div>

      <div className="recent-farm-activity-list">
        {listToRender.map((item, idx) => (
          <div key={idx} className="farm-activity-row-card flex-between">
            <div className="activity-row-left flex-align">
              <div className="activity-icon-badge">{item.icon || '📜'}</div>
              <div className="activity-row-main">
                <div className="act-title-row flex-align">
                  <strong className="act-type-name">{item.type || item.description}</strong>
                  {item.target && <span className="act-target-pill">{item.target}</span>}
                </div>
                <p className="act-desc-text">{item.desc || item.description}</p>
              </div>
            </div>

            <div className="activity-row-right flex-align">
              <span className="act-time-pill">{item.time || item.date}</span>
              <span className={`badge ${item.badgeClass || 'badge-neutral'}`}>
                {item.status || 'Logged'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentHealthEvents;

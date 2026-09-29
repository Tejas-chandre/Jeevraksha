import React from 'react';
import { useNavigate } from 'react-router-dom';

const RecentActivity = ({ healthRecords = [] }) => {
  const navigate = useNavigate();

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Recent Health Activity</h3>
          <p className="dash-section-subtitle">Latest health events from your farm.</p>
        </div>
        <button
          type="button"
          className="btn-link-action"
          onClick={() => navigate('/farmer/health-records')}
        >
          View All Health Records →
        </button>
      </div>

      {healthRecords.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '24px', textAlign: 'center', color: '#64748b' }}>
          No recent health activities logged yet.
        </div>
      ) : (
        <div className="recent-activity-timeline-list">
          {healthRecords.slice(0, 5).map((ev) => (
            <div key={ev.id} className="timeline-activity-card">
              <div className="activity-time-pill">{ev.date}</div>
              <div className="activity-card-body flex-between">
                <div className="activity-left flex-align">
                  <div className="activity-icon-box">🩺</div>
                  <div className="activity-main-info">
                    <div className="act-header flex-align">
                      <strong className="act-type-title">{ev.issue}</strong>
                      <span className="act-target-tag">{ev.animalTag || ev.species}</span>
                    </div>
                    <p className="act-details-text">{ev.diagnosis}</p>
                  </div>
                </div>

                <span className="badge badge-success">{ev.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentActivity;

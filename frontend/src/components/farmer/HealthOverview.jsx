import React from 'react';
import { useNavigate } from 'react-router-dom';

const HealthOverview = ({ livestockList = [], healthRecords = [] }) => {
  const navigate = useNavigate();

  const total = livestockList.length;
  const healthy = livestockList.filter(a => a.healthStatus === 'Healthy' || !a.healthStatus).length;
  const treatment = livestockList.filter(a => a.healthStatus === 'Under Treatment').length;
  const healthIssues = livestockList.filter(a => a.healthStatus === 'Needs Attention' || a.healthStatus === 'Critical').length;
  const pct = total > 0 ? Math.round((healthy / total) * 100) : 0;

  const activeAlerts = healthRecords.filter(r => r.status === 'Active' || r.status === 'Needs Attention' || r.status === 'Under Treatment');

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Farm Health Status</h3>
        <p className="dash-section-subtitle">Current health condition of your livestock.</p>
      </div>

      <div className="health-status-two-col">
        {/* LEFT COLUMN: Overall Farm Health Card */}
        <div className="overall-health-card">
          <div className="health-card-header flex-between">
            <div>
              <h4 className="health-card-title">Overall Farm Health</h4>
              <span className="health-card-subtitle">Herd Health Assessment</span>
            </div>
            <span className={`status-pill-badge ${healthIssues > 0 ? 'badge-danger' : 'badge-normal'}`}>
              ● {healthIssues > 0 ? 'NEEDS ATTENTION' : 'NORMAL'}
            </span>
          </div>

          <p className="health-card-description">
            {healthIssues > 0
              ? 'Some animals require health monitoring. Check active logs and consult assigned veterinary officers.'
              : total > 0
              ? 'All registered animals are in good condition. Continue regular monitoring and vaccination schedules.'
              : 'No livestock health issues logged. Register animals to track overall herd health.'}
          </p>

          <div className="health-percentage-block">
            <div className="pct-header flex-between">
              <span className="pct-label">Herd Immunity & Health Score</span>
              <span className="pct-num">{pct}% Healthy</span>
            </div>
            <div className="health-full-progress-bar">
              <div className="health-fill-bar" style={{ width: `${pct}%` }}></div>
            </div>
          </div>

          <div className="health-stats-row-breakdown">
            <div className="hstat-item hstat-green">
              <span className="hstat-val">{healthy}</span>
              <span className="hstat-lbl">Healthy</span>
            </div>
            <div className="hstat-item hstat-orange">
              <span className="hstat-val">{treatment}</span>
              <span className="hstat-lbl">Under Treatment</span>
            </div>
            <div className="hstat-item hstat-red">
              <span className="hstat-val">{healthIssues}</span>
              <span className="hstat-lbl">Health Issues</span>
            </div>
            <div className="hstat-item hstat-blue">
              <span className="hstat-val">{total}</span>
              <span className="hstat-lbl">Total Registered</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Compact Health Alerts */}
        <div className="health-alerts-panel-card">
          <div className="alerts-card-header flex-between">
            <h4 className="alerts-card-title">Health Alerts</h4>
            <span className="alerts-count-badge">{activeAlerts.length} Active</span>
          </div>

          <div className="compact-alerts-list">
            {activeAlerts.length > 0 ? (
              activeAlerts.map((rec) => (
                <div key={rec.id} className="compact-alert-item alert-danger-item">
                  <div className="alert-item-icon">🩺</div>
                  <div className="alert-item-content">
                    <strong className="alert-item-title">{rec.issue || 'Health Alert'}</strong>
                    <p className="alert-item-msg">{rec.animalTag ? `Animal Tag: ${rec.animalTag}` : rec.diagnosis}</p>
                    <button
                      type="button"
                      className="btn-alert-link"
                      onClick={() => navigate('/farmer/health-records')}
                    >
                      View Report →
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '4px' }}>✓</span>
                <strong style={{ fontSize: '14px', color: '#102A43' }}>No active health alerts</strong>
                <p style={{ fontSize: '12px', marginTop: '2px' }}>Your farm currently has no critical health alerts.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthOverview;

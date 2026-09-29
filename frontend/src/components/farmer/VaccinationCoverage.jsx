import React from 'react';
import { useNavigate } from 'react-router-dom';

const VaccinationCoverage = ({ data }) => {
  const navigate = useNavigate();
  const vaccinated = data.vaccinated || 96;
  const due = data.due || 20;
  const overdue = data.overdue || 12;
  const pct = data.coveragePercentage || 75;

  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Vaccination Coverage</h3>
          <p className="section-sub">Herd immunization progress and overdue doses</p>
        </div>
        <button
          className="btn-view-all"
          onClick={() => navigate('/farmer/vaccination')}
        >
          View Vaccination Records →
        </button>
      </div>

      <div className="vaccination-coverage-card">
        <div className="vac-coverage-left">
          <div className="circle-progress-wrapper">
            <span className="progress-value">{pct}%</span>
            <span className="progress-lbl">Coverage</span>
          </div>
        </div>

        <div className="vac-coverage-right">
          <div className="vac-stat-pill green">
            <span className="pill-val">{vaccinated}</span>
            <span className="pill-lbl">Vaccinated</span>
          </div>

          <div className="vac-stat-pill blue">
            <span className="pill-val">{due}</span>
            <span className="pill-lbl">Due Soon</span>
          </div>

          <div className="vac-stat-pill red">
            <span className="pill-val">{overdue}</span>
            <span className="pill-lbl">Overdue</span>
          </div>
        </div>
      </div>

      <div className="alert-card alert-warning" style={{ marginTop: '1rem' }}>
        <span className="alert-card-icon">⚠️</span>
        <p className="alert-card-msg">{data.note || '12 animals have overdue vaccinations.'}</p>
      </div>
    </div>
  );
};

export default VaccinationCoverage;

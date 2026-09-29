import React from 'react';
import { useNavigate } from 'react-router-dom';

const TreatmentOverview = ({ data }) => {
  const navigate = useNavigate();

  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Treatment Overview</h3>
          <p className="section-sub">Active veterinary care and clinical treatment progress</p>
        </div>
        <button
          className="btn-view-all"
          onClick={() => navigate('/farmer/health-records')}
        >
          View Treatment Records →
        </button>
      </div>

      <div className="treatment-summary-grid">
        <div className="treatment-box orange">
          <span className="treat-num">{data.underTreatment || 8}</span>
          <span className="treat-lbl">Animals Under Treatment</span>
        </div>

        <div className="treatment-box blue">
          <span className="treat-num">{data.newTreatments || 3}</span>
          <span className="treat-lbl">New Treatments</span>
        </div>

        <div className="treatment-box green">
          <span className="treat-num">{data.completedTreatments || 12}</span>
          <span className="treat-lbl">Completed Treatments</span>
        </div>

        <div className="treatment-box purple">
          <span className="treat-num">{data.followUpsDue || 4}</span>
          <span className="treat-lbl">Follow-ups Due</span>
        </div>
      </div>
    </div>
  );
};

export default TreatmentOverview;

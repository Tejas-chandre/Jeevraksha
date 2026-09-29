import React from 'react';
import { useNavigate } from 'react-router-dom';

const AffectedLivestock = ({ affectedList = [] }) => {
  const navigate = useNavigate();

  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Affected Livestock & Symptom Clusters</h3>
          <p className="section-sub">Highlighting animals exhibiting similar health symptoms to detect herd trends early</p>
        </div>
        <button
          className="btn-view-all"
          onClick={() => navigate('/farmer/health-records')}
        >
          View Health Records →
        </button>
      </div>

      <div className="table-responsive-wrapper">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Animal Type</th>
              <th>Symptom / Health Issue</th>
              <th>Similar Cases</th>
              <th>Status</th>
              <th>Last Reported</th>
            </tr>
          </thead>
          <tbody>
            {affectedList.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.type}</strong></td>
                <td>{item.symptoms}</td>
                <td>
                  <span className="badge badge-warning">
                    {item.similarCases} Animals Affected
                  </span>
                </td>
                <td>
                  <span className={`badge ${item.status === 'Under Observation' ? 'badge-info' : item.status === 'Under Treatment' ? 'badge-warning' : 'badge-danger'}`}>
                    {item.status}
                  </span>
                </td>
                <td>{item.lastReported}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AffectedLivestock;

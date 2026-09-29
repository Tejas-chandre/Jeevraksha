import React from 'react';

const HealthHistory = ({ history = [] }) => {
  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Health History Timeline</h3>
          <p className="section-sub">Chronological health status logs and observations</p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="empty-tab-text">No health history events logged yet.</p>
      ) : (
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Health Status</th>
              <th>Health Issue / Observation</th>
              <th>Diagnosis</th>
              <th>Notes</th>
              <th>Updated By</th>
            </tr>
          </thead>
          <tbody>
            {history.map((rec, idx) => (
              <tr key={idx}>
                <td><strong>{rec.date}</strong></td>
                <td><span className="badge badge-success">{rec.status}</span></td>
                <td>{rec.issue}</td>
                <td>{rec.diagnosis || 'N/A'}</td>
                <td>{rec.notes}</td>
                <td>{rec.updatedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default HealthHistory;

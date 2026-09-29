import React from 'react';

const TreatmentHistory = ({ history = [] }) => {
  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Treatment History</h3>
          <p className="section-sub">Veterinary treatment logs and clinical care history</p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="empty-tab-text">No treatment records logged yet.</p>
      ) : (
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Health Issue</th>
              <th>Treatment Provided</th>
              <th>Duration</th>
              <th>Veterinary Notes</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {history.map((rec, idx) => (
              <tr key={idx}>
                <td><strong>{rec.date}</strong></td>
                <td>{rec.issue}</td>
                <td>{rec.treatment}</td>
                <td>{rec.duration}</td>
                <td>{rec.notes}</td>
                <td>
                  <span className={`badge ${rec.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>
                    {rec.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default TreatmentHistory;

import React from 'react';

const VaccinationHistory = ({ history = [] }) => {
  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Vaccination History</h3>
          <p className="section-sub">Recorded immunizations and upcoming due dates</p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="empty-tab-text">No vaccination records logged yet.</p>
      ) : (
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Vaccine Name</th>
              <th>Date Administered</th>
              <th>Next Due Date</th>
              <th>Dose / Administration Info</th>
              <th>Recorded By</th>
            </tr>
          </thead>
          <tbody>
            {history.map((rec, idx) => (
              <tr key={idx}>
                <td><strong>{rec.vaccine}</strong></td>
                <td>{rec.date}</td>
                <td><span className="badge badge-info">{rec.nextDueDate}</span></td>
                <td>{rec.info}</td>
                <td>{rec.recordedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default VaccinationHistory;

import React from 'react';

const VeterinaryVisits = ({ visits = [] }) => {
  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Veterinary On-Farm Visits</h3>
          <p className="section-sub">Consultations, clinical exams, and officer recommendations</p>
        </div>
      </div>

      {visits.length === 0 ? (
        <p className="empty-tab-text">No veterinary visits recorded yet.</p>
      ) : (
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Visit Date</th>
              <th>Attending Veterinarian</th>
              <th>Reason for Visit</th>
              <th>Clinical Findings</th>
              <th>Recommendations</th>
              <th>Follow-up Date</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((rec, idx) => (
              <tr key={idx}>
                <td><strong>{rec.visitDate}</strong></td>
                <td>{rec.doctor}</td>
                <td>{rec.reason}</td>
                <td>{rec.findings}</td>
                <td>{rec.recommendations}</td>
                <td><span className="badge badge-info">{rec.followUpDate}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default VeterinaryVisits;

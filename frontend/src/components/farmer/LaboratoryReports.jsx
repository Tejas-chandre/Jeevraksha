import React from 'react';

const LaboratoryReports = ({ reports = [] }) => {
  return (
    <div className="farmer-card-section">
      <div className="section-header-row">
        <div>
          <h3 className="section-title">Diagnostic Laboratory Reports</h3>
          <p className="section-sub">Certified laboratory test results and diagnostic findings</p>
        </div>
      </div>

      {reports.length === 0 ? (
        <p className="empty-tab-text">No laboratory reports uploaded yet.</p>
      ) : (
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Test Date</th>
              <th>Test Name</th>
              <th>Sample Type</th>
              <th>Diagnostic Result</th>
              <th>Remarks</th>
              <th>Diagnostic Laboratory</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((rec, idx) => (
              <tr key={idx}>
                <td><strong>{rec.testDate}</strong></td>
                <td>{rec.testName}</td>
                <td>{rec.sampleType}</td>
                <td><span className="badge badge-success">{rec.result}</span></td>
                <td>{rec.remarks}</td>
                <td>{rec.laboratory}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default LaboratoryReports;

import React from 'react';
import { getStatusBadge } from './VaccinationRecordsTable';

const VaccinationHistoryTable = ({ records = [] }) => {
  const completedRecords = records.filter((r) => r.status === 'Completed');

  return (
    <div className="health-table-card-container" style={{ marginBottom: '24px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '1.15rem' }}>Vaccination History</h3>
          <p className="dash-section-subtitle">Previous vaccination records and administered doses.</p>
        </div>
        <span className="results-count-pill">
          {completedRecords.length} completed
        </span>
      </div>

      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Animal / Batch</th>
              <th>Vaccine</th>
              <th>Dose Number</th>
              <th>Date Administered</th>
              <th>Administered By</th>
              <th style={{ textAlign: 'right' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {completedRecords.map((item) => (
              <tr key={item.id} className="table-data-row">
                <td>
                  <strong style={{ color: '#102A43' }}>{item.animalId}</strong>
                </td>
                <td>{item.vaccineName}</td>
                <td>{item.doseNumber || 'Dose 1'}</td>
                <td>{item.dateGiven}</td>
                <td>
                  <span className="hrec-by-pill">{item.administeredBy}</span>
                </td>
                <td style={{ textAlign: 'right' }}>{getStatusBadge(item.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VaccinationHistoryTable;

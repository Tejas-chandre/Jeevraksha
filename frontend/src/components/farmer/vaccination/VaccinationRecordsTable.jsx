import React from 'react';

export const getStatusBadge = (status) => {
  switch (status) {
    case 'Completed':
      return <span className="rtype-badge rtype-green">🟢 Completed</span>;
    case 'Upcoming':
    case 'Scheduled':
      return <span className="rtype-badge rtype-blue">🔵 Upcoming</span>;
    case 'Due Soon':
      return <span className="rtype-badge rtype-orange">🟠 Due Soon</span>;
    case 'Overdue':
      return <span className="rtype-badge rtype-red">🔴 Overdue</span>;
    default:
      return <span className="rtype-badge rtype-neutral">{status}</span>;
  }
};

const VaccinationRecordsTable = ({ records = [], onViewDetails, onClearFilters }) => {
  if (!records || records.length === 0) {
    return (
      <div className="health-card-container" style={{ marginBottom: '24px', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💉</div>
        <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#102A43', marginBottom: '0.5rem' }}>No Vaccination Records Found</h4>
        <p style={{ fontSize: '0.92rem', color: '#64748b', maxWidth: '460px', margin: '0 auto 1.5rem' }}>
          No vaccination schedules match your current search or filters.
        </p>
        <button type="button" className="btn-hfilter-clear" onClick={onClearFilters}>
          Clear Filters
        </button>
      </div>
    );
  }

  return (
    <div className="health-table-card-container" style={{ marginBottom: '24px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '1.15rem' }}>Vaccination Records</h3>
          <p className="dash-section-subtitle">Current and upcoming vaccination schedule.</p>
        </div>
        <span className="results-count-pill">
          {records.length} {records.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* DESKTOP TABLE */}
      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Animal / Batch ID</th>
              <th>Vaccine Name</th>
              <th>Date Given</th>
              <th>Next Due Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map((item) => (
              <tr key={item.id} className="table-data-row">
                <td>
                  <div>
                    <strong style={{ color: '#102A43', display: 'block' }}>{item.animalId}</strong>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{item.species}</span>
                  </div>
                </td>

                <td>
                  <strong style={{ color: '#102A43' }}>{item.vaccineName}</strong>
                </td>

                <td>
                  <span style={{ color: item.dateGiven === '—' ? '#94a3b8' : '#102A43', fontWeight: 600 }}>
                    {item.dateGiven}
                  </span>
                </td>

                <td>
                  <span style={{ color: '#102A43', fontWeight: 700 }}>{item.nextDueDate}</span>
                </td>

                <td>{getStatusBadge(item.status)}</td>

                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-view-record-primary"
                    onClick={() => onViewDetails(item)}
                  >
                    View Details →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS VIEW */}
      <div className="mobile-cards-container">
        {records.map((item) => (
          <div key={item.id} className="livestock-mobile-card-redesigned">
            <div className="mcard-top flex-between">
              <div>
                <strong style={{ color: '#102A43' }}>{item.animalId}</strong>
                <span style={{ display: 'block', fontSize: '0.78rem', color: '#64748b' }}>{item.vaccineName}</span>
              </div>
              {getStatusBadge(item.status)}
            </div>

            <div style={{ margin: '0.75rem 0', fontSize: '0.85rem', color: '#475569' }}>
              <div>Date Given: <strong>{item.dateGiven}</strong></div>
              <div>Next Due: <strong>{item.nextDueDate}</strong></div>
            </div>

            <div className="mcard-footer flex-between">
              <span className="hrec-by-pill">{item.administeredBy}</span>
              <button
                type="button"
                className="btn-view-record-primary"
                onClick={() => onViewDetails(item)}
              >
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VaccinationRecordsTable;

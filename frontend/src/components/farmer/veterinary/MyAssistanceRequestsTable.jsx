import React from 'react';

export const getAssistanceStatusBadge = (status) => {
  switch (status) {
    case 'Pending':
      return <span className="rtype-badge rtype-orange">🟡 Pending</span>;
    case 'Assigned':
      return <span className="rtype-badge rtype-blue">🔵 Assigned</span>;
    case 'In Progress':
      return <span className="rtype-badge rtype-orange">🟠 In Progress</span>;
    case 'Completed':
      return <span className="rtype-badge rtype-green">🟢 Completed</span>;
    case 'Cancelled':
      return <span className="rtype-badge rtype-neutral">⚪ Cancelled</span>;
    default:
      return <span className="rtype-badge rtype-neutral">{status}</span>;
  }
};

const MyAssistanceRequestsTable = ({ requests = [], onViewRequestDetail }) => {
  if (!requests || requests.length === 0) {
    return (
      <div className="health-table-card-container" style={{ marginBottom: '24px', padding: '32px 20px', textAlign: 'center' }}>
        <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '8px' }}>🩺</span>
        <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#102A43', marginBottom: '4px' }}>No assistance requests submitted</h4>
        <p style={{ fontSize: '13px', color: '#64748b' }}>Your submitted farm visit and consultation requests will appear here.</p>
      </div>
    );
  }

  return (
    <div className="health-table-card-container" style={{ marginBottom: '24px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '1.15rem' }}>My Assistance Requests</h3>
          <p className="dash-section-subtitle">Track previously submitted assistance requests and response statuses.</p>
        </div>
        <span className="results-count-pill">
          {requests.length} {requests.length === 1 ? 'request' : 'requests'}
        </span>
      </div>

      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Animal</th>
              <th>Issue</th>
              <th>Assistance Type</th>
              <th>Requested Date</th>
              <th>Assigned Professional</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((item) => (
              <tr key={item.id} className="table-data-row">
                <td>
                  <strong style={{ color: '#102A43' }}>{item.id}</strong>
                </td>
                <td>{item.animalId}</td>
                <td>{item.healthIssue}</td>
                <td>
                  <span className="hrec-by-pill">{item.assistanceType}</span>
                </td>
                <td>{item.requestedDate}</td>
                <td>{item.assignedProfessional}</td>
                <td>{getAssistanceStatusBadge(item.status)}</td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-view-record-primary"
                    onClick={() => onViewRequestDetail(item)}
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MyAssistanceRequestsTable;

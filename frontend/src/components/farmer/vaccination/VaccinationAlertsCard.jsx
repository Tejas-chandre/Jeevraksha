import React from 'react';

const VaccinationAlertsCard = ({ records = [] }) => {
  const overdueRecords = records.filter((r) => r.status === 'Overdue');
  const dueSoonRecords = records.filter((r) => r.status === 'Due Soon');

  return (
    <div className="health-card-container" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '16px' }}>
        <h3 className="dash-section-title">Vaccination Alerts</h3>
        <p className="dash-section-subtitle">Automated immunization reminders and field notifications.</p>
      </div>

      {overdueRecords.length === 0 && dueSoonRecords.length === 0 ? (
        <div className="positive-green-alert-box flex-align" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1.25rem', borderRadius: '14px', gap: '1rem' }}>
          <span style={{ fontSize: '1.8rem' }}>✓</span>
          <div>
            <strong style={{ fontSize: '1rem', color: '#15803d', display: 'block' }}>All vaccinations up to date!</strong>
            <span style={{ fontSize: '0.85rem', color: '#166534' }}>
              No overdue or immediate vaccination alerts for your livestock.
            </span>
          </div>
        </div>
      ) : (
        <div className="alerts-stack-list flex-col" style={{ gap: '1rem' }}>
          {overdueRecords.map((item) => (
            <div key={item.id} className="overdue-alert-item flex-between" style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '1rem 1.25rem', borderRadius: '14px' }}>
              <div className="flex-align" style={{ gap: '0.85rem' }}>
                <span style={{ fontSize: '1.5rem' }}>⚠️</span>
                <div>
                  <strong style={{ color: '#991b1b', fontSize: '0.98rem' }}>
                    {item.animalId} is overdue for {item.vaccineName} vaccination.
                  </strong>
                  <p style={{ fontSize: '0.84rem', color: '#b91c1c', marginTop: '0.15rem' }}>
                    Please contact a veterinarian or field worker.
                  </p>
                </div>
              </div>

              <span className="rtype-badge rtype-red">Overdue</span>
            </div>
          ))}

          {dueSoonRecords.map((item) => (
            <div key={item.id} className="due-soon-alert-item flex-between" style={{ background: '#fff7ed', border: '1px solid #fed7aa', padding: '1rem 1.25rem', borderRadius: '14px' }}>
              <div className="flex-align" style={{ gap: '0.85rem' }}>
                <span style={{ fontSize: '1.5rem' }}>🟠</span>
                <div>
                  <strong style={{ color: '#9a3412', fontSize: '0.98rem' }}>
                    {item.animalId} — {item.vaccineName} due on {item.nextDueDate}.
                  </strong>
                  <p style={{ fontSize: '0.84rem', color: '#c2410c', marginTop: '0.15rem' }}>
                    Schedule an appointment with your local paravet.
                  </p>
                </div>
              </div>

              <span className="rtype-badge rtype-orange">Due Soon</span>
            </div>
          ))}
        </div>
      )}

      <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '1rem', fontStyle: 'italic' }}>
        Note: This is an immunization reminder schedule only and does not diagnose disease or prescribe medications.
      </p>
    </div>
  );
};

export default VaccinationAlertsCard;

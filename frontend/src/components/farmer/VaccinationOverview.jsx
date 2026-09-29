import React from 'react';

const VaccinationOverview = ({ vaccinations = [] }) => {
  const records = Array.isArray(vaccinations) ? vaccinations : [];
  return (
    <section className="vaccination-overview-card">
      <div className="vaccination-overview-header">
        <h3>Vaccination Overview</h3>
        <span>{records.length} record{records.length === 1 ? '' : 's'}</span>
      </div>
      {records.length === 0 ? (
        <div className="empty-state">No vaccination records are available yet.</div>
      ) : (
        <div className="vaccination-overview-list">
          {records.map((vac) => (
            <div className="vaccination-overview-row" key={vac._recordId || vac.id || `${vac.vaccineName}-${vac.date}`}>
              <div>
                <strong>{vac.vaccineName || vac.vaccine || 'Vaccination'}</strong>
                <span>{vac.animalName || vac.tagNumber || vac.animalId || 'Livestock'}</span>
              </div>
              <div>
                <span>{vac.date ? new Date(vac.date).toLocaleDateString() : 'Date not recorded'}</span>
                <span>{vac.status || (vac.nextDueDate ? `Next: ${new Date(vac.nextDueDate).toLocaleDateString()}` : '')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default VaccinationOverview;

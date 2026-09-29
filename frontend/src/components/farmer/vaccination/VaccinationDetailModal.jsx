import React from 'react';

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusBadge = (status = 'Up to Date') => {
  const s = String(status).toLowerCase();
  if (s.includes('up to date') || s.includes('healthy') || s.includes('current')) {
    return <span className="vax-status-badge up-to-date">🟢 Up to Date</span>;
  }
  if (s.includes('due soon') || s.includes('upcoming')) {
    return <span className="vax-status-badge due-soon">🟡 Due Soon</span>;
  }
  if (s.includes('overdue') || s.includes('late')) {
    return <span className="vax-status-badge overdue">🔴 Overdue</span>;
  }
  return <span className="vax-status-badge not-vaccinated">⚪ Not Vaccinated</span>;
};

const VaccinationDetailModal = ({ record, onClose, allRecords = [] }) => {
  if (!record) return null;

  // Find all vaccination records for this animal
  const animalIdVal = record.animalId || record.id || '';
  const tagVal = record.tagNumber || record.tagId || 'N/A';
  const speciesVal = record.species || record.category || 'Cattle';
  const breedVal = record.breed || 'Standard';

  const animalHistory = allRecords.filter(
    (item) =>
      (item.animalId && item.animalId === animalIdVal) ||
      (item.tagNumber && item.tagNumber === tagVal)
  );

  const historyList = animalHistory.length > 0 ? animalHistory : [record];

  return (
    <div className="vax-modal-backdrop" onClick={onClose}>
      <div
        className="vax-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid #F1F7F4' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <span style={{ fontSize: '1.8rem' }}>
                {speciesVal === 'Cattle' ? '🐄' : speciesVal === 'Buffalo' ? '🐃' : speciesVal === 'Goat' ? '🐐' : speciesVal === 'Sheep' ? '🐑' : '🐔'}
              </span>
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {record.name || `${speciesVal} • Tag ${tagVal}`}
                </h3>
                <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 600 }}>
                  {speciesVal} • {breedVal}
                </span>
              </div>
            </div>

            {/* SEPARATED ANIMAL ID & TAG ID */}
            <div style={{ display: 'flex', gap: '14px', marginTop: '8px', fontSize: '0.82rem' }}>
              <div>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Animal ID: </span>
                <strong style={{ fontFamily: 'monospace', color: '#0F172A' }}>{animalIdVal}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Tag ID: </span>
                <strong style={{ color: '#047857' }}>{tagVal}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            {getStatusBadge(record.status)}
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'transparent', border: 'none', fontSize: '1.3rem', color: '#64748B', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* OVERVIEW CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '24px' }}>
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Total Vaccinations</span>
            <strong style={{ fontSize: '1.1rem', color: '#0F172A' }}>{historyList.length} Doses</strong>
          </div>
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Last Administered</span>
            <strong style={{ fontSize: '0.86rem', color: '#0F172A' }}>{formatDate(record.date)}</strong>
          </div>
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Next Due Date</span>
            <strong style={{ fontSize: '0.86rem', color: '#047857' }}>{formatDate(record.nextDueDate)}</strong>
          </div>
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Primary Vaccine</span>
            <strong style={{ fontSize: '0.86rem', color: '#0F172A' }}>{record.vaccineName || 'FMD Vaccine'}</strong>
          </div>
        </div>

        {/* VACCINATION TIMELINE */}
        <div>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 4px 0' }}>
            Vaccination History
          </h4>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '0 0 14px 0' }}>
            Chronological record of immunizations administered to this animal.
          </p>

          <div className="vax-timeline-list">
            {historyList.map((item, idx) => (
              <div key={idx} className="vax-timeline-item">
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '0.94rem', color: '#0F172A' }}>
                      💉 {item.vaccineName || 'Vaccination Dose'}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700, background: '#ECFDF5', padding: '2px 10px', borderRadius: '999px' }}>
                      {formatDate(item.date)}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', fontSize: '0.8rem', color: '#475569', margin: '6px 0' }}>
                    {item.dose && <div><strong>Dose:</strong> {item.dose}</div>}
                    {item.route && <div><strong>Route:</strong> {item.route}</div>}
                    {item.batchNumber && <div><strong>Batch:</strong> {item.batchNumber}</div>}
                    {item.administeredBy && <div><strong>Administered By:</strong> {item.administeredBy}</div>}
                  </div>

                  {item.notes && (
                    <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '6px 0 0 0', fontStyle: 'italic' }}>
                      "{item.notes}"
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CLOSE BUTTON */}
        <div style={{ marginTop: '24px', paddingTop: '14px', borderTop: '1px solid #F1F7F4', textAlign: 'right' }}>
          <button
            type="button"
            className="btn-clear-vax-filters"
            onClick={onClose}
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
};

export default VaccinationDetailModal;

import React, { useEffect, useState } from 'react';

const getRecordTypeBadge = (type) => {
  switch (type) {
    case 'Health Issue': return <span className="rtype-badge rtype-red">🚨 Health Issue</span>;
    case 'Diagnosis': return <span className="rtype-badge rtype-orange">🩺 Diagnosis</span>;
    case 'Treatment': return <span className="rtype-badge rtype-blue">💊 Treatment</span>;
    case 'Vaccination': return <span className="rtype-badge rtype-green">💉 Vaccination</span>;
    case 'Veterinary Visit': return <span className="rtype-badge rtype-purple">👨‍⚕️ Veterinary Visit</span>;
    case 'Laboratory Report': return <span className="rtype-badge rtype-indigo">🧪 Lab Report</span>;
    case 'Recovery / Follow-up': return <span className="rtype-badge rtype-teal">✅ Recovery</span>;
    case 'Mortality': return <span className="rtype-badge rtype-red">⚰️ Mortality</span>;
    default: return <span className="rtype-badge rtype-neutral">{type || 'Record'}</span>;
  }
};

const HealthRecordsTable = ({ records = [], isMortality = false, selectedIds = [], allSelected = false, onToggleAll, onToggleOne, onViewRecord, onViewAnimalProfile, onClearFilters }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  useEffect(() => { setCurrentPage(1); }, [records.length, isMortality]);

  if (!records.length) {
    return (
      <div className="health-card-container" style={{ marginBottom: '24px', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{isMortality ? '⚰️' : '🩺'}</div>
        <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#102A43', marginBottom: '0.5rem' }}>{isMortality ? 'No Mortality Records Found' : 'No Health Records Found'}</h4>
        <p style={{ fontSize: '0.92rem', color: '#64748b', maxWidth: '460px', margin: '0 auto 1.5rem' }}>No records match your current search or filters.</p>
        <button type="button" className="btn-hfilter-clear" onClick={onClearFilters}>Clear Filters</button>
      </div>
    );
  }

  const totalPages = Math.ceil(records.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRecords = records.slice(startIndex, startIndex + pageSize);

  return (
    <div className="health-table-card-container" style={{ marginBottom: '24px' }}>
      <div className="health-table-card-header flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '1.15rem' }}>{isMortality ? 'MORTALITY RECORDS' : 'HEALTH RECORDS'}</h3>
          <p className="dash-section-subtitle">{isMortality ? 'Historical mortality reports' : 'Recent and historical health events'}</p>
        </div>
        <span className="results-count-pill">{records.length} {records.length === 1 ? 'record' : 'records'} found</span>
      </div>

      <div className="desktop-table-container">
        <table className="farmer-data-table">
          <thead>
            <tr>
              <th style={{ width: '48px' }}><input aria-label="Select all records" type="checkbox" checked={allSelected} onChange={onToggleAll} /></th>
              <th>DATE & TIME</th><th>ANIMAL / GROUP</th><th>RECORD TYPE</th><th>DETAILS</th><th>RECORDED BY</th><th style={{ textAlign: 'right' }}>ACTION</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRecords.map((item) => {
              const id = String(item.id);
              const tag = item.animalTag || item.tagNumber || item.billaNumber || '—';
              return (
                <tr key={id} className="table-data-row">
                  <td><input aria-label={`Select ${tag}`} type="checkbox" checked={selectedIds.includes(id)} onChange={() => onToggleOne(item)} /></td>
                  <td><div className="hdate-cell flex-align" style={{ gap: '0.5rem' }}><span className="cal-icon">📅</span><div><strong className="hdate-text">{item.date || '—'}</strong><span className="htime-text">{item.time || '—'}</span></div></div></td>
                  <td>
                    <div>
                      <strong style={{ display: 'block' }}>{item.animalName || item.animalId || item.category || 'Group'}</strong>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: '#64748b' }}>Billa / Tag: {tag} • {item.category || item.species || 'Livestock'}</span>
                    </div>
                  </td>
                  <td>{getRecordTypeBadge(item.recordType)}</td>
                  <td><p className="hdetails-text">{item.details || item.issue || '—'}</p></td>
                  <td><span className="hrec-by-pill">{item.recordedBy || 'Farmer'}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" className="btn-view-record-primary" onClick={() => onViewRecord(item)}>View Record →</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {totalPages > 1 && <div className="table-pagination-footer flex-between"><span className="page-info-text">Showing {startIndex + 1}–{Math.min(startIndex + pageSize, records.length)} of {records.length} records</span><div className="pagination-buttons flex-align" style={{ gap: '0.5rem' }}><button type="button" className="btn-page-step" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>Previous</button>{Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => <button key={pageNum} type="button" className={`btn-page-num ${currentPage === pageNum ? 'active' : ''}`} onClick={() => setCurrentPage(pageNum)}>{pageNum}</button>)}<button type="button" className="btn-page-step" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>Next</button></div></div>}
      </div>

      <div className="mobile-cards-container">
        {paginatedRecords.map((item) => {
          const id = String(item.id); const tag = item.animalTag || item.tagNumber || item.billaNumber || '—';
          return <div key={id} className="livestock-mobile-card-redesigned"><div className="mcard-top flex-between"><div><input aria-label={`Select ${tag}`} type="checkbox" checked={selectedIds.includes(id)} onChange={() => onToggleOne(item)} style={{ marginRight: '8px' }} /><strong style={{ color: '#102A43' }}>{item.animalName || item.animalId || item.category}</strong><span style={{ display: 'block', fontSize: '0.76rem', color: '#64748b' }}>Tag: {tag} • {item.date} {item.time}</span></div>{getRecordTypeBadge(item.recordType)}</div><p style={{ fontSize: '0.88rem', color: '#334155', margin: '0.75rem 0' }}>{item.details || item.issue}</p><div className="mcard-footer flex-between"><span className="hrec-by-pill">{item.recordedBy || 'Farmer'}</span><button type="button" className="btn-view-record-primary" onClick={() => onViewRecord(item)}>View Record →</button></div></div>;
        })}
      </div>
    </div>
  );
};

export default HealthRecordsTable;

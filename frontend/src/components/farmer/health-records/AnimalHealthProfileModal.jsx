import React from 'react';

const AnimalHealthProfileModal = ({ animalRecord, allRecords = [], onClose }) => {
  if (!animalRecord) return null;

  const animalHistory = allRecords
    .filter((r) => r.animalId === animalRecord.animalId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '720px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <span className="farm-id-badge" style={{ marginBottom: '0.4rem', display: 'inline-block' }}>
              Animal Profile
            </span>
            <h3 className="modal-title">Animal Health Profile</h3>
            <p className="modal-sub">{animalRecord.animalId} - {animalRecord.animalName}</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form-body" style={{ marginTop: '1rem' }}>
          {/* ANIMAL PROFILE HERO */}
          <div className="animal-hero-card flex-between" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1.25rem', borderRadius: '16px', marginBottom: '1.5rem' }}>
            <div className="flex-align" style={{ gap: '1rem' }}>
              <span style={{ fontSize: '2.5rem' }}>
                {animalRecord.category === 'Cattle' ? '🐄' :
                 animalRecord.category === 'Buffalo' ? '🦬' :
                 animalRecord.category === 'Goat' ? '🐐' :
                 animalRecord.category === 'Sheep' ? '🐑' : '🐔'}
              </span>
              <div>
                <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#102A43' }}>
                  {animalRecord.animalName} ({animalRecord.animalId})
                </h4>
                <p style={{ fontSize: '0.85rem', color: '#475569' }}>
                  Tag: {animalRecord.tagNumber} • Species: {animalRecord.category} • Breed: {animalRecord.breed} • Age: {animalRecord.age} • Gender: {animalRecord.gender}
                </p>
              </div>
            </div>
            <span className="status-pill-badge badge-normal">● {animalRecord.status || 'Healthy'}</span>
          </div>

          {/* COMPLETE HEALTH TIMELINE */}
          <h4 className="dash-section-title" style={{ fontSize: '1.1rem', marginBottom: '0.4rem' }}>
            COMPLETE HEALTH TIMELINE
          </h4>
          <p className="dash-section-subtitle" style={{ marginBottom: '1rem' }}>
            Sorted newest record first ({animalHistory.length} events logged).
          </p>

          <div className="animal-timeline-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {animalHistory.map((item) => (
              <div key={item.id} className="timeline-item-card flex-between" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.25rem' }}>
                <div className="flex-align" style={{ gap: '0.85rem' }}>
                  <span style={{ fontSize: '1.4rem' }}>
                    {item.recordType === 'Vaccination' ? '💉' :
                     item.recordType === 'Treatment' ? '💊' :
                     item.recordType === 'Laboratory Report' ? '🧪' :
                     item.recordType === 'Veterinary Visit' ? '🩺' : '📜'}
                  </span>
                  <div>
                    <div className="flex-align" style={{ gap: '0.6rem' }}>
                      <strong style={{ fontSize: '0.95rem', color: '#102A43' }}>{item.recordType}</strong>
                      <span style={{ fontSize: '0.76rem', color: '#64748b', background: '#f1f5f9', padding: '0.15rem 0.55rem', borderRadius: '8px' }}>
                        {item.date}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.15rem' }}>{item.details}</p>
                  </div>
                </div>

                <span className="hrec-by-pill">{item.recordedBy}</span>
              </div>
            ))}
          </div>

          <div className="modal-footer-actions" style={{ marginTop: '1.5rem', textAlign: 'right' }}>
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnimalHealthProfileModal;

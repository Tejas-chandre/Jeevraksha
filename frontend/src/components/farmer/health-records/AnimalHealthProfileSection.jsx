import React from 'react';

const AnimalHealthProfileSection = ({ selectedAnimal, allRecords = [] }) => {
  return (
    <div className="health-card-container" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '16px' }}>
        <h3 className="dash-section-title">ANIMAL HEALTH PROFILE</h3>
        <p className="dash-section-subtitle">Complete health timeline of the selected animal</p>
      </div>

      {!selectedAnimal ? (
        <div className="empty-profile-box flex-align flex-center" style={{ flexDirection: 'column', padding: '2.5rem 1.5rem', background: '#f8fafc', borderRadius: '14px', border: '1.5px dashed #cbd5e1', textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🐄</span>
          <p style={{ fontSize: '0.98rem', fontWeight: 600, color: '#475569', maxWidth: '400px' }}>
            Select an animal from the records above to view its complete health history.
          </p>
        </div>
      ) : (
        <div>
          {/* ANIMAL HEADER BANNER */}
          <div className="animal-header-banner flex-between" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1.25rem 1.5rem', borderRadius: '14px', marginBottom: '1.5rem' }}>
            <div className="flex-align" style={{ gap: '1.25rem' }}>
              <span style={{ fontSize: '2.8rem' }}>
                {selectedAnimal.category === 'Cattle' ? '🐄' :
                 selectedAnimal.category === 'Buffalo' ? '🦬' :
                 selectedAnimal.category === 'Goat' ? '🐐' :
                 selectedAnimal.category === 'Sheep' ? '🐑' : '🐔'}
              </span>
              <div>
                <h4 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#102A43', marginBottom: '0.2rem' }}>
                  {selectedAnimal.animalName || selectedAnimal.animalId} ({selectedAnimal.animalId})
                </h4>
                <p style={{ fontSize: '0.88rem', color: '#475569' }}>
                  {selectedAnimal.category} • {selectedAnimal.breed || 'Standard'} • {selectedAnimal.gender || 'Female'} • {selectedAnimal.age || 'Adult'}
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="status-pill-badge badge-normal" style={{ fontSize: '0.82rem', padding: '0.35rem 0.85rem' }}>
                HEALTH STATUS: {selectedAnimal.status || 'Healthy'}
              </span>
            </div>
          </div>

          {/* COMPLETE HEALTH TIMELINE */}
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#102A43', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '1.25rem' }}>
            COMPLETE HEALTH TIMELINE
          </h4>

          {(() => {
            const history = allRecords
              .filter((r) => r.animalId === selectedAnimal.animalId)
              .sort((a, b) => new Date(b.date) - new Date(a.date));

            if (history.length === 0) {
              return <p style={{ fontSize: '0.88rem', color: '#64748b' }}>No historical events recorded for this animal.</p>;
            }

            return (
              <div className="vertical-connected-timeline">
                {history.map((item, idx) => (
                  <div key={item.id} className="timeline-node-item">
                    <div className="timeline-left-marker">
                      <div className="timeline-circle-node">●</div>
                      {idx < history.length - 1 && <div className="timeline-connecting-line"></div>}
                    </div>

                    <div className="timeline-right-content-card">
                      <div className="flex-between" style={{ marginBottom: '0.35rem' }}>
                        <div className="flex-align" style={{ gap: '0.6rem' }}>
                          <strong style={{ fontSize: '0.98rem', color: '#102A43' }}>
                            {item.date} — {item.recordType}
                          </strong>
                        </div>
                        <span className="hrec-by-pill">{item.recordedBy}</span>
                      </div>
                      <p style={{ fontSize: '0.88rem', color: '#475569' }}>{item.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default AnimalHealthProfileSection;

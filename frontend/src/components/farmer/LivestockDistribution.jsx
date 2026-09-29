import React from 'react';

const speciesMeta = [
  { species: 'Cattle', icon: '🐄', color: '#00A944' },
  { species: 'Buffalo', icon: '🐃', color: '#0284c7' },
  { species: 'Goat', icon: '🐐', color: '#d97706' },
  { species: 'Sheep', icon: '🐑', color: '#7e22ce' },
  { species: 'Poultry', icon: '🐔', color: '#e11d48' },
];

const LivestockDistribution = ({ livestockList = [] }) => {
  const total = livestockList.length;

  const distribution = speciesMeta.map((s) => {
    const count = livestockList.filter(a => (a.category || a.species || '').toLowerCase() === s.species.toLowerCase()).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return { ...s, count, pct };
  });

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block">
        <h3 className="dash-section-title">Livestock Distribution</h3>
        <p className="dash-section-subtitle">Species breakdown across your farm.</p>
      </div>

      {total === 0 ? (
        <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '24px', textAlign: 'center', color: '#64748b' }}>
          No registered livestock records available to calculate distribution.
        </div>
      ) : (
        <div className="species-distribution-grid">
          {distribution.map((item) => (
            <div key={item.species} className="species-card-item">
              <div className="species-card-top flex-between">
                <div className="species-name-group">
                  <span className="species-icon">{item.icon}</span>
                  <span className="species-name">{item.species}</span>
                </div>
                <span className="species-pct-pill">{item.pct}%</span>
              </div>

              <div className="species-count-text">
                <strong>{item.count}</strong> {item.species === 'Poultry' ? 'batches / flocks' : 'animals'}
              </div>

              <div className="species-bar-container">
                <div
                  className="species-bar-fill"
                  style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LivestockDistribution;

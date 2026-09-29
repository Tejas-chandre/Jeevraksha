import React from 'react';
import { useNavigate } from 'react-router-dom';

const LivestockSummary = ({ summary = {} }) => {
  const navigate = useNavigate();

  const speciesList = [
    {
      key: 'cattle',
      name: 'Cattle',
      icon: '🐄',
      count: summary.cattle || 24,
      desc: 'Cows, Bulls & Calves',
    },
    {
      key: 'buffalo',
      name: 'Buffalo',
      icon: '🦬',
      count: summary.buffalo || 18,
      desc: 'Buffaloes & Calves',
    },
    {
      key: 'goat',
      name: 'Goat',
      icon: '🐐',
      count: summary.goat || 35,
      desc: 'Goats & Kids',
    },
    {
      key: 'sheep',
      name: 'Sheep',
      icon: '🐑',
      count: summary.sheep || 21,
      desc: 'Sheep & Lambs',
    },
    {
      key: 'poultry',
      name: 'Poultry',
      icon: '🐔',
      count: summary.poultry || 30,
      desc: 'Flock Birds',
    },
  ];

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Livestock Summary</h3>
          <p className="dash-section-subtitle">
            Total registered animals and birds by species across your farm.
          </p>
        </div>
      </div>

      <div className="species-summary-cards-grid">
        {speciesList.map((item) => (
          <div key={item.key} className="species-card">
            <div className="species-card-icon-container">{item.icon}</div>
            <h4 className="species-card-title">{item.name}</h4>
            <div className="species-card-count">{item.count}</div>
            <p className="species-card-desc">{item.desc}</p>

            <button
              type="button"
              className="btn-species-action"
              onClick={() => navigate('/farmer/livestock')}
            >
              View animals →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LivestockSummary;

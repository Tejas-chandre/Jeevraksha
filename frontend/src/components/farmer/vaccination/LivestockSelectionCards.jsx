import React from 'react';
import { livestockCategories } from '../../../data/vaccinationData';

const LivestockSelectionCards = ({ selectedSpecies, onSelectSpecies }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '12px' }}>
        <h3 className="dash-section-title">Select Livestock</h3>
        <p className="dash-section-subtitle">Choose a livestock category to view vaccination status.</p>
      </div>

      <div className="livestock-selection-5grid">
        <div
          className={`species-select-card ${selectedSpecies === 'All' ? 'selected' : ''}`}
          onClick={() => onSelectSpecies('All')}
        >
          <span className="species-card-icon">🐾</span>
          <h4 className="species-card-name">All Livestock</h4>
          <span className="species-card-count">All registered</span>
        </div>

        {livestockCategories.map((item) => (
          <div
            key={item.species}
            className={`species-select-card ${selectedSpecies === item.species ? 'selected' : ''}`}
            onClick={() => onSelectSpecies(item.species)}
          >
            <span className="species-card-icon">{item.icon}</span>
            <h4 className="species-card-name">{item.species}</h4>
            <span className="species-card-count">
              {item.count} {item.species === 'Poultry' ? 'layers' : 'animals'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LivestockSelectionCards;

import React from 'react';

const speciesCategories = [
  { id: 'Cattle', name: 'Cattle', icon: '🐄', examples: 'Cow, Bull, Calf' },
  { id: 'Buffalo', name: 'Buffalo', icon: '🦬', examples: 'Buffalo, Buffalo Calf' },
  { id: 'Goat', name: 'Goat', icon: '🐐', examples: 'Goat, Kid' },
  { id: 'Sheep', name: 'Sheep', icon: '🐑', examples: 'Sheep, Lamb' },
  { id: 'Poultry', name: 'Poultry', icon: '🐔', examples: 'Chicken, Duck, Farmed Birds' },
];

const LivestockCategories = ({ selectedCategory, onSelectCategory, livestockList = [] }) => {
  const getCategoryCount = (catId) => {
    return livestockList.filter((item) => item.category === catId).length;
  };

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Livestock by Species</h3>
          <p className="dash-section-subtitle">Your registered animals grouped by species.</p>
        </div>
        {selectedCategory !== 'All' && (
          <button
            type="button"
            className="btn-link-action"
            onClick={() => onSelectCategory('All')}
          >
            Show All Species →
          </button>
        )}
      </div>

      <div className="species-cards-grid-5">
        {speciesCategories.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const count = getCategoryCount(cat.id);
          return (
            <div
              key={cat.id}
              className={`species-card-box ${isActive ? 'active-species-card' : ''}`}
              onClick={() => onSelectCategory(cat.id)}
            >
              <div className="species-card-header flex-between">
                <div className="species-soft-icon-circle">{cat.icon}</div>
                <span className="species-registered-pill">{count} Registered</span>
              </div>

              <div className="species-card-body">
                <h4 className="species-name-heading">{cat.name}</h4>
                <p className="species-examples-text">{cat.examples}</p>
              </div>

              <div className="species-card-footer">
                <span className="species-action-link">
                  {isActive ? 'Selected ✓' : `View ${cat.name} →`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LivestockCategories;

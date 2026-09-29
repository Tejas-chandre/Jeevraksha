import React from 'react';

const HealthSearchBar = ({ searchTerm, setSearchTerm }) => {
  return (
    <div className="health-card-container" style={{ marginBottom: '20px' }}>
      <h4 className="health-card-section-heading">SEARCH RECORDS</h4>
      <p className="health-card-section-sub">Search by Animal ID, Name or Tag Number</p>

      <div className="health-search-input-wrapper" style={{ marginTop: '12px' }}>
        <span className="hsearch-icon">🔍</span>
        <input
          type="text"
          className="hsearch-field-input"
          placeholder="Search Animal ID, name or tag number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button
            type="button"
            className="btn-hsearch-clear"
            onClick={() => setSearchTerm('')}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};

export default HealthSearchBar;

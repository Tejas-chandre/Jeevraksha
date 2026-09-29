import React from 'react';

const VaccinationSearchFilterCard = ({
  searchTerm,
  setSearchTerm,
  selectedLivestock,
  setSelectedLivestock,
  selectedVaccine,
  setSelectedVaccine,
  selectedStatus,
  setSelectedStatus,
  selectedDate,
  setSelectedDate,
  onClearFilters,
}) => {
  return (
    <div className="health-card-container" style={{ marginBottom: '24px' }}>
      <h4 className="health-card-section-heading" style={{ marginBottom: '12px' }}>SEARCH & FILTERS</h4>

      <div className="health-search-input-wrapper" style={{ marginBottom: '16px' }}>
        <span className="hsearch-icon">🔍</span>
        <input
          type="text"
          className="hsearch-field-input"
          placeholder="Search by Animal ID, Batch ID or Vaccine name..."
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

      <div className="vaccination-filter-grid">
        <div className="hfilter-item-group">
          <label className="hfilter-label">Livestock</label>
          <select
            className="hfilter-select"
            value={selectedLivestock}
            onChange={(e) => setSelectedLivestock(e.target.value)}
          >
            <option value="All">All Livestock</option>
            <option value="Cattle">Cattle</option>
            <option value="Buffalo">Buffalo</option>
            <option value="Goat">Goat</option>
            <option value="Sheep">Sheep</option>
            <option value="Poultry">Poultry</option>
          </select>
        </div>

        <div className="hfilter-item-group">
          <label className="hfilter-label">Vaccine</label>
          <select
            className="hfilter-select"
            value={selectedVaccine}
            onChange={(e) => setSelectedVaccine(e.target.value)}
          >
            <option value="All">All Vaccines</option>
            <option value="FMD">FMD (Foot & Mouth)</option>
            <option value="HS">HS (Hemorrhagic Septicemia)</option>
            <option value="BQ">BQ (Black Quarter)</option>
            <option value="PPR">PPR Vaccine</option>
            <option value="Ranikhet">Ranikhet LaSota</option>
          </select>
        </div>

        <div className="hfilter-item-group">
          <label className="hfilter-label">Status</label>
          <select
            className="hfilter-select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Due Soon">Due Soon</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        <div className="hfilter-item-group">
          <label className="hfilter-label">Date</label>
          <select
            className="hfilter-select"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          >
            <option value="All">All Dates</option>
            <option value="This Month">This Month</option>
            <option value="Next Month">Next Month</option>
            <option value="Overdue Only">Overdue Only</option>
          </select>
        </div>

        <button
          type="button"
          className="btn-hfilter-clear"
          onClick={onClearFilters}
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
};

export default VaccinationSearchFilterCard;

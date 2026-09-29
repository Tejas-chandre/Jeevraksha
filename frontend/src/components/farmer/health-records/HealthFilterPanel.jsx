import React from 'react';

const HealthFilterPanel = ({
  selectedLivestock,
  setSelectedLivestock,
  selectedRecordType,
  setSelectedRecordType,
  selectedDateRange,
  setSelectedDateRange,
  onClearFilters,
}) => {
  return (
    <div className="health-card-container" style={{ marginBottom: '24px' }}>
      <h4 className="health-card-section-heading">FILTERS</h4>

      <div className="health-filter-panel-grid" style={{ marginTop: '12px' }}>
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
          <label className="hfilter-label">Record Type</label>
          <select
            className="hfilter-select"
            value={selectedRecordType}
            onChange={(e) => setSelectedRecordType(e.target.value)}
          >
            <option value="All">All Record Types</option>
            <option value="Health Issue">Health Issue</option>
            <option value="Diagnosis">Diagnosis</option>
            <option value="Treatment">Treatment</option>
            <option value="Vaccination">Vaccination</option>
            <option value="Veterinary Visit">Veterinary Visit</option>
            <option value="Laboratory Report">Laboratory Report</option>
            <option value="Recovery / Follow-up">Recovery / Follow-up</option>
          </select>
        </div>

        <div className="hfilter-item-group">
          <label className="hfilter-label">Date</label>
          <select
            className="hfilter-select"
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value)}
          >
            <option value="All">All Dates</option>
            <option value="Today">Today</option>
            <option value="Last 7 Days">Last 7 Days</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="Last 3 Months">Last 3 Months</option>
            <option value="This Year">This Year</option>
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

export default HealthFilterPanel;

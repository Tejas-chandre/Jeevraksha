import React from 'react';

const AlertFilterBar = ({
  searchTerm,
  setSearchTerm,
  typeFilter,
  setTypeFilter,
  severityFilter,
  setSeverityFilter,
  statusFilter,
  setStatusFilter,
  sortOrder,
  setSortOrder,
  onClearFilters,
}) => {
  return (
    <div className="health-card-container" style={{ marginBottom: '24px' }}>
      <div className="flex-between" style={{ marginBottom: '14px' }}>
        <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>Alert Center</h4>
        <span className="results-count-pill" style={{ fontSize: '12px' }}>Live Filtering Active</span>
      </div>

      <div className="alert-filter-controls-row">{/* SEARCH INPUT */}
        <div className="alert-search-row">
          <input
            type="text"
            className="hsearch-field-input"
            placeholder="🔍 Search disease, livestock, location, title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* TYPE FILTER */}
        <div style={{ minWidth: '130px' }}>
          <select
            className="hfilter-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            <option value="Disease">Disease Alerts</option>
            <option value="Health">Health Notes</option>
            <option value="Weather">Weather Alerts</option>
            <option value="Vaccination">Vaccination</option>
          </select>
        </div>

        {/* SEVERITY FILTER */}
        <div style={{ minWidth: '140px' }}>
          <select
            className="hfilter-select"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="All">All Severity</option>
            <option value="HIGH">🔴 High Priority</option>
            <option value="MEDIUM">🟠 Medium Priority</option>
            <option value="GENERAL">🔵 General Info</option>
          </select>
        </div>

        {/* STATUS FILTER */}
        <div style={{ minWidth: '130px' }}>
          <select
            className="hfilter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Unread">🔔 Unread</option>
            <option value="Read">✓ Read</option>
          </select>
        </div>

        {/* SORT ORDER */}
        <div style={{ minWidth: '120px' }}>
          <select
            className="hfilter-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="Latest">Latest First</option>
            <option value="Oldest">Oldest First</option>
          </select>
        </div>

        {/* CLEAR BUTTON */}
        <button
          type="button"
          className="btn-hfilter-clear"
          onClick={onClearFilters}
          style={{ height: '42px', padding: '0 1rem' }}
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
};

export default AlertFilterBar;
